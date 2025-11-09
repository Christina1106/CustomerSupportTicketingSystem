namespace CSTSystem.Models
{
    public class Ticket
    {
        public int TicketId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;

        public TicketPriority Priority { get; set; } = TicketPriority.Medium;
        public TicketStatus Status { get; set; } = TicketStatus.Open;
        public DateTime CreatedDate { get; set; } = DateTime.Now;
        public DateTime? UpdatedDate { get; set; }
        // Foreign keys
        public int CreatedById { get; set; }
        public User CreatedBy { get; set; } = null!;
        public int? AssignedToId { get; set; }
        public User? AssignedTo { get; set; }
        
        public ICollection<Comment> Comments { get; set; } = new List<Comment>();
    }

    public enum TicketPriority
    {
        Low = 1,Medium = 2, High = 3,Critical = 4
    }
    public enum TicketStatus
    {
        Open = 1, Assigned = 2, InProgress = 3, Resolved = 4, Closed = 5
    }
}
