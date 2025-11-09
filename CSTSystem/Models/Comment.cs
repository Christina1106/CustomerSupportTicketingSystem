namespace CSTSystem.Models
{
    public class Comment
    {
        public int CommentId { get; set; }
        public int TicketId { get; set; }
        public int UserId { get; set; }
        public string Message { get; set; } = string.Empty;
        public DateTime CreatedDate { get; set; } = DateTime.Now;

        public Ticket Ticket { get; set; } = null!;
        public User User { get; set; } = null!;
    }
}
