using CSTSystem.Models;

namespace CSTSystem.Repositories
{
    public interface IUserRepository
    {
        // Basic CRUD operations
        Task<IEnumerable<User>> GetAllAsync();
        Task<User?> GetByIdAsync(int id);
        Task<User> AddAsync(User user);
        Task UpdateAsync(User user);
        Task DeleteAsync(int id);

        // Custom user operations
        Task<User?> GetByEmailAsync(string email);
        Task<IEnumerable<User>> GetUsersByRoleAsync(UserRole role);
        Task<bool> UpdateUserStatusAsync(int userId, bool isActive);
    }
}
