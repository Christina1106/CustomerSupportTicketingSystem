namespace CSTSystem.DTOs
{
    public class CommentCreateDto
    {
        public int TicketId { get; set; }
        public int UserId { get; set; }      // who created the comment 
        public string Message { get; set; } = string.Empty;
    }
}
