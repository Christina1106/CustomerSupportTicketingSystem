using System.Net.Sockets;
using System.Xml.Linq;

namespace CSTSystem.Models
{
    public class User
    {
        public int UserId { get; set; }

        public string FullName { get; set; } = string.Empty;

        public string Email { get; set; } = string.Empty;

        public string Password { get; set; } = string.Empty;

        public UserRole Role { get; set; } = UserRole.Customer;

        public bool IsActive { get; set; } = true;

        // Navigation properties
        public ICollection<Ticket> CreatedTickets { get; set; } = new List<Ticket>();   // Created by user
        public ICollection<Ticket> AssignedTickets { get; set; } = new List<Ticket>();  // Assigned to agent
        public ICollection<Comment> Comments { get; set; } = new List<Comment>();      // Comments posted
    }

    public enum UserRole
    {
        Admin = 1,Agent = 2,Customer = 3
    }
}
