using Microsoft.EntityFrameworkCore;
using CSTSystem.Data;
using CSTSystem.Models;

namespace CSTSystem.Repositories
{
    public class CommentRepository : ICommentRepository
    {
        private readonly CstSystemDbContext _context;

        public CommentRepository(CstSystemDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Comment>> GetByTicketAsync(int ticketId)
        {
            return await _context.Comments
                .Where(c => c.TicketId == ticketId)
                .Include(c => c.User)
                .OrderBy(c => c.CreatedDate)
                .ToListAsync();
        }

        public async Task<Comment> AddAsync(Comment comment)
        {
            _context.Comments.Add(comment);
            await _context.SaveChangesAsync();
            // include User before return if needed
            await _context.Entry(comment).Reference(c => c.User).LoadAsync();
            return comment;
        }

        public async Task DeleteAsync(int commentId)
        {
            var comment = await _context.Comments.FindAsync(commentId);
            if (comment == null) return;
            _context.Comments.Remove(comment);
            await _context.SaveChangesAsync();
        }

        public async Task<Comment?> GetByIdAsync(int id)
        {
            return await _context.Comments
                .Include(c => c.User)
                .FirstOrDefaultAsync(c => c.CommentId == id);
        }

    }
}
