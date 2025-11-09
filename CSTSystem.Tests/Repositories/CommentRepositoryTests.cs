using NUnit.Framework;
using System;
using System.Linq;
using System.Reflection;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using CSTSystem.Data;
using CSTSystem.Models;
using CSTSystem.Repositories;

namespace CSTSystem.Tests.Repositories
{
    public class CommentRepositoryTests
    {
        private CstSystemDbContext CreateContext(string dbName)
        {
            var options = new DbContextOptionsBuilder<CstSystemDbContext>()
                .UseInMemoryDatabase(databaseName: dbName)
                .Options;
            return new CstSystemDbContext(options);
        }

        // Helper: find the first writable string property on Comment (used as the "content" field)
        private static PropertyInfo? FindCommentTextProperty()
        {
            var prop = typeof(Comment)
                .GetProperties(BindingFlags.Public | BindingFlags.Instance)
                .FirstOrDefault(p => p.PropertyType == typeof(string) && p.CanRead && p.CanWrite);

            return prop;
        }

        private static void SetCommentText(Comment comment, string value)
        {
            var prop = FindCommentTextProperty();
            if (prop == null) throw new InvalidOperationException("No writable string property found on Comment model.");
            prop.SetValue(comment, value);
        }

        private static string? GetCommentText(Comment comment)
        {
            var prop = FindCommentTextProperty();
            if (prop == null) throw new InvalidOperationException("No writable string property found on Comment model.");
            return prop.GetValue(comment) as string;
        }

        [Test]
        public async Task AddAsync_AddsComment_AndLoadsUser()
        {
            using var context = CreateContext(nameof(AddAsync_AddsComment_AndLoadsUser));

            var user = new User { Email = "commenter@x.com", IsActive = true };
            context.Users.Add(user);
            await context.SaveChangesAsync();

            var ticket = new Ticket
            {
                Title = "T",
                Description = "D",
                CreatedById = user.UserId,
                Status = TicketStatus.Open,
                CreatedDate = DateTime.UtcNow
            };
            context.Tickets.Add(ticket);
            await context.SaveChangesAsync();

            var repo = new CommentRepository(context);

            var comment = new Comment
            {
                TicketId = ticket.TicketId,
                UserId = user.UserId,
                CreatedDate = DateTime.UtcNow
            };
            // set text via reflection so tests don't depend on exact property name
            SetCommentText(comment, "Hello world");

            var added = await repo.AddAsync(comment);

            Assert.IsNotNull(added);
            Assert.IsNotNull(added.User, "AddAsync should load the User reference before returning");

            var addedText = GetCommentText(added);
            Assert.AreEqual("Hello world", addedText);
        }

        [Test]
        public async Task GetByTicketAsync_ReturnsComments_InOrder()
        {
            using var context = CreateContext(nameof(GetByTicketAsync_ReturnsComments_InOrder));

            var user = new User { Email = "u@u.com", IsActive = true };
            context.Users.Add(user);
            await context.SaveChangesAsync();

            var ticket = new Ticket { Title = "T", Description = "D", CreatedById = user.UserId, Status = TicketStatus.Open, CreatedDate = DateTime.UtcNow };
            context.Tickets.Add(ticket);
            await context.SaveChangesAsync();

            var first = new Comment { TicketId = ticket.TicketId, UserId = user.UserId, CreatedDate = DateTime.UtcNow.AddMinutes(-5) };
            SetCommentText(first, "First");
            var second = new Comment { TicketId = ticket.TicketId, UserId = user.UserId, CreatedDate = DateTime.UtcNow };
            SetCommentText(second, "Second");

            context.Comments.Add(first);
            context.Comments.Add(second);
            await context.SaveChangesAsync();

            var repo = new CommentRepository(context);
            var comments = (await repo.GetByTicketAsync(ticket.TicketId)).ToList();

            Assert.AreEqual(2, comments.Count);
            Assert.AreEqual("First", GetCommentText(comments[0]));
            Assert.AreEqual("Second", GetCommentText(comments[1]));
            Assert.IsTrue(comments.All(c => c.User != null), "Each comment should include the User navigation property");
        }

        [Test]
        public async Task GetByIdAsync_ReturnsComment_WithUser()
        {
            using var context = CreateContext(nameof(GetByIdAsync_ReturnsComment_WithUser));

            var user = new User { Email = "single@x.com", IsActive = true };
            context.Users.Add(user);
            await context.SaveChangesAsync();

            var ticket = new Ticket { Title = "T", Description = "D", CreatedById = user.UserId, Status = TicketStatus.Open, CreatedDate = DateTime.UtcNow };
            context.Tickets.Add(ticket);
            await context.SaveChangesAsync();

            var comment = new Comment { TicketId = ticket.TicketId, UserId = user.UserId, CreatedDate = DateTime.UtcNow };
            SetCommentText(comment, "Solo");

            context.Comments.Add(comment);
            await context.SaveChangesAsync();

            var repo = new CommentRepository(context);
            var fetched = await repo.GetByIdAsync(comment.CommentId);

            Assert.IsNotNull(fetched);
            Assert.AreEqual("Solo", GetCommentText(fetched));
            Assert.IsNotNull(fetched.User);
        }

        [Test]
        public async Task DeleteAsync_RemovesComment()
        {
            using var context = CreateContext(nameof(DeleteAsync_RemovesComment));

            var user = new User { Email = "del@x.com", IsActive = true };
            context.Users.Add(user);
            await context.SaveChangesAsync();

            var ticket = new Ticket { Title = "T", Description = "D", CreatedById = user.UserId, Status = TicketStatus.Open, CreatedDate = DateTime.UtcNow };
            context.Tickets.Add(ticket);
            await context.SaveChangesAsync();

            var comment = new Comment { TicketId = ticket.TicketId, UserId = user.UserId, CreatedDate = DateTime.UtcNow };
            SetCommentText(comment, "ToDelete");

            context.Comments.Add(comment);
            await context.SaveChangesAsync();

            var repo = new CommentRepository(context);
            await repo.DeleteAsync(comment.CommentId);

            var exists = await context.Comments.FindAsync(comment.CommentId);
            Assert.IsNull(exists, "Comment should be deleted from the DB");
        }
    }
}
