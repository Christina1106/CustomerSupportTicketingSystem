namespace CSTSystem.DTOs
{
    public class TicketCreateDto
    {
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Priority { get; set; }
        public int CreatedById { get; set; }
    }
}
