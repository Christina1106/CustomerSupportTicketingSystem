using NUnit.Framework;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using CSTSystem.Data;
using CSTSystem.Models;
using CSTSystem.Repositories;

namespace CSTSystem.Tests.Repositories
{
    public class UserRepositoryTests
    {
        private CstSystemDbContext CreateContext(string dbName)
        {
            var options = new DbContextOptionsBuilder<CstSystemDbContext>()
                .UseInMemoryDatabase(databaseName: dbName)
                .Options;
            return new CstSystemDbContext(options);
        }

        [Test]
        public async Task AddAsync_ShouldAddUserSuccessfully()
        {
            using var context = CreateContext(nameof(AddAsync_ShouldAddUserSuccessfully));
            var repo = new UserRepository(context);

            var user = new User
            {
                Email = "test@example.com",
                IsActive = true
                // add required fields here if your model requires them, e.g. Role = UserRole.Customer
            };

            await repo.AddAsync(user);

            var all = (await repo.GetAllAsync()).ToList();
            Assert.AreEqual(1, all.Count);
            Assert.AreEqual("test@example.com", all[0].Email);
        }

        [Test]
        public async Task GetByEmailAsync_ShouldReturnUser_WhenEmailExists()
        {
            using var context = CreateContext(nameof(GetByEmailAsync_ShouldReturnUser_WhenEmailExists));
            context.Users.Add(new User { Email = "john@example.com", IsActive = true });
            await context.SaveChangesAsync();

            var repo = new UserRepository(context);
            var result = await repo.GetByEmailAsync("john@example.com");

            Assert.IsNotNull(result);
            Assert.AreEqual("john@example.com", result.Email);
        }

        [Test]
        public async Task UpdateUserStatusAsync_ShouldUpdateStatusSuccessfully()
        {
            using var context = CreateContext(nameof(UpdateUserStatusAsync_ShouldUpdateStatusSuccessfully));
            var user = new User { Email = "inactive@example.com", IsActive = false };
            context.Users.Add(user);
            await context.SaveChangesAsync();

            var repo = new UserRepository(context);
            var ok = await repo.UpdateUserStatusAsync(user.UserId, true);

            Assert.IsTrue(ok);
            var updated = await repo.GetByIdAsync(user.UserId);
            Assert.IsNotNull(updated);
            Assert.IsTrue(updated.IsActive);
        }
    }
}
