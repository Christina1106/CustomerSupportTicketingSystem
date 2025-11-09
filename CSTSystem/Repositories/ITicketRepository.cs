using CSTSystem.Models;

namespace CSTSystem.Repositories
{
    public interface ITicketRepository
    {
        Task<IEnumerable<Ticket>> GetAllAsync();
        Task<Ticket?> GetByIdAsync(int id);
        Task<IEnumerable<Ticket>> GetByCreatorAsync(int creatorId);
        Task<IEnumerable<Ticket>> GetByAssignedToAsync(int agentId);
        Task<IEnumerable<Ticket>> GetByStatusAsync(TicketStatus status);

        Task AddAsync(Ticket ticket);
        Task UpdateAsync(Ticket ticket);
        Task DeleteAsync(int id);

        // convenience operations
        Task<bool> AssignTicketAsync(int ticketId, int agentUserId);
        Task<bool> UpdateStatusAsync(int ticketId, TicketStatus newStatus);
    }
}
