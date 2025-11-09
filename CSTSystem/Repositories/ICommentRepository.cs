using CSTSystem.Models;

namespace CSTSystem.Repositories
{
    public interface ICommentRepository
    {
        Task<IEnumerable<Comment>> GetByTicketAsync(int ticketId);
        Task<Comment> AddAsync(Comment comment);
        Task DeleteAsync(int commentId);

        Task<Comment?> GetByIdAsync(int id);
    }
}
