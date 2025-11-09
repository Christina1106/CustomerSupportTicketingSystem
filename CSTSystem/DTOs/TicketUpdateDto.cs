namespace CSTSystem.DTOs
{
    public class TicketUpdateDto
    {
        public string? Title { get; set; }
        public string? Description { get; set; }
        public string? Priority { get; set; }    // optional change
        public string? Status { get; set; }      // optional change
        public int? AssignedToId { get; set; }   // reassign ticket
    }
}
