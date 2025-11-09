using NUnit.Framework;
using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using CSTSystem.Data;
using CSTSystem.Models;
using CSTSystem.Repositories;

namespace CSTSystem.Tests.Repositories
{
    public class TicketRepositoryTests
    {
        private CstSystemDbContext CreateContext(string dbName)
        {
            var options = new DbContextOptionsBuilder<CstSystemDbContext>()
                .UseInMemoryDatabase(databaseName: dbName)
                .Options;
            return new CstSystemDbContext(options);
        }

        [Test]
        public async Task AddAndGetById_IncludesNavigationProperties()
        {
            using var context = CreateContext(nameof(AddAndGetById_IncludesNavigationProperties));

            // seed users to link to tickets (add required fields if your model needs them)
            var creator = new User { Email = "creator@x.com", IsActive = true };
            var assignee = new User { Email = "agent@x.com", IsActive = true };
            context.Users.AddRange(creator, assignee);
            await context.SaveChangesAsync();

            var repo = new TicketRepository(context);

            var ticket = new Ticket
            {
                Title = "Issue 1",
                Description = "Desc",
                CreatedById = creator.UserId,
                AssignedToId = assignee.UserId,
                Status = TicketStatus.Open,
                CreatedDate = DateTime.UtcNow
            };

            await repo.AddAsync(ticket);

            var fetched = await repo.GetByIdAsync(ticket.TicketId);

            Assert.IsNotNull(fetched, "fetched ticket should not be null");
            Assert.AreEqual("Issue 1", fetched.Title);
            Assert.IsNotNull(fetched.CreatedBy, "CreatedBy navigation should be loaded");
            Assert.AreEqual(creator.Email, fetched.CreatedBy.Email);
            Assert.IsNotNull(fetched.AssignedTo, "AssignedTo navigation should be loaded");
            Assert.AreEqual(assignee.Email, fetched.AssignedTo.Email);
        }

        [Test]
        public async Task AssignTicketAsync_SetsAssignedToIdAndReturnsTrue()
        {
            using var context = CreateContext(nameof(AssignTicketAsync_SetsAssignedToIdAndReturnsTrue));

            var creator = new User { Email = "creator2@x.com", IsActive = true };
            var agent = new User { Email = "agent2@x.com", IsActive = true };
            context.Users.AddRange(creator, agent);
            await context.SaveChangesAsync();

            var ticket = new Ticket
            {
                Title = "T",
                Description = "D",
                CreatedById = creator.UserId,
                Status = TicketStatus.Open,
                CreatedDate = DateTime.UtcNow
            };
            context.Tickets.Add(ticket);
            await context.SaveChangesAsync();

            var repo = new TicketRepository(context);
            var ok = await repo.AssignTicketAsync(ticket.TicketId, agent.UserId);

            Assert.IsTrue(ok, "AssignTicketAsync should return true for existing ticket");
            var updated = await repo.GetByIdAsync(ticket.TicketId);
            Assert.AreEqual(agent.UserId, updated.AssignedToId);
        }

        [Test]
        public async Task UpdateStatusAsync_ChangesStatusAndReturnsTrue()
        {
            using var context = CreateContext(nameof(UpdateStatusAsync_ChangesStatusAndReturnsTrue));

            var creator = new User { Email = "creator3@x.com", IsActive = true };
            context.Users.Add(creator);
            await context.SaveChangesAsync();

            var ticket = new Ticket
            {
                Title = "T2",
                Description = "D",
                CreatedById = creator.UserId,
                Status = TicketStatus.Open,
                CreatedDate = DateTime.UtcNow
            };
            context.Tickets.Add(ticket);
            await context.SaveChangesAsync();

            var repo = new TicketRepository(context);
            var ok = await repo.UpdateStatusAsync(ticket.TicketId, TicketStatus.Closed);

            Assert.IsTrue(ok, "UpdateStatusAsync should return true for existing ticket");
            var updated = await repo.GetByIdAsync(ticket.TicketId);
            Assert.AreEqual(TicketStatus.Closed, updated.Status);
        }
    }
}
