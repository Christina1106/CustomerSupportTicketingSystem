using CSTSystem.DTOs;
using CSTSystem.Models;
using CSTSystem.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace CSTSystem.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class TicketsController : ControllerBase
    {
        private readonly ITicketRepository _repo;

        public TicketsController(ITicketRepository repo)
        {
            _repo = repo;
        }

        // Helper: Extract user ID from token
        private int GetUserIdFromClaims()
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(claim, out var id) ? id : 0;
        }

        // ============================================================
        // GET: api/tickets
        // Admin & Agent → all tickets; Customer → own tickets
        // ============================================================
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var role = User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
            var userId = GetUserIdFromClaims();
            if (userId == 0) return Unauthorized();

            IEnumerable<Ticket> tickets;

            if (string.Equals(role, "Admin", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(role, "Agent", StringComparison.OrdinalIgnoreCase))
            {
                tickets = await _repo.GetAllAsync();
            }
            else
            {
                tickets = await _repo.GetByCreatorAsync(userId);
            }

            var result = tickets.Select(t => new TicketReadDto
            {
                TicketId = t.TicketId,
                Title = t.Title,
                Description = t.Description,
                Priority = t.Priority.ToString(),
                Status = t.Status.ToString(),
                CreatedById = t.CreatedById,
                CreatedByName = t.CreatedBy?.FullName ?? string.Empty,
                AssignedToId = t.AssignedToId,
                AssignedToName = t.AssignedTo?.FullName ?? "Unassigned",
                CreatedDate = t.CreatedDate,
                UpdatedDate = t.UpdatedDate
            });

            return Ok(result);
        }

        // ============================================================
        // GET: api/tickets/{id}
        // ============================================================
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var role = User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
            var userId = GetUserIdFromClaims();
            if (userId == 0) return Unauthorized();

            var ticket = await _repo.GetByIdAsync(id);
            if (ticket == null) return NotFound();

            // only Admin/Agent or ticket creator can view
            if (!string.Equals(role, "Admin", StringComparison.OrdinalIgnoreCase) &&
                !string.Equals(role, "Agent", StringComparison.OrdinalIgnoreCase) &&
                ticket.CreatedById != userId)
            {
                return Forbid();
            }

            var dto = new TicketReadDto
            {
                TicketId = ticket.TicketId,
                Title = ticket.Title,
                Description = ticket.Description,
                Priority = ticket.Priority.ToString(),
                Status = ticket.Status.ToString(),
                CreatedById = ticket.CreatedById,
                CreatedByName = ticket.CreatedBy?.FullName ?? string.Empty,
                AssignedToId = ticket.AssignedToId,
                AssignedToName = ticket.AssignedTo?.FullName ?? "Unassigned",
                CreatedDate = ticket.CreatedDate,
                UpdatedDate = ticket.UpdatedDate
            };

            return Ok(dto);
        }

        // ============================================================
        // POST: api/tickets
        // ============================================================
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] TicketCreateDto dto)
        {
            if (dto == null) return BadRequest("Invalid data");

            var userId = GetUserIdFromClaims();
            if (userId == 0) return Unauthorized();

            var ticket = new Ticket
            {
                Title = dto.Title,
                Description = dto.Description,
                Priority = Enum.TryParse<TicketPriority>(dto.Priority, true, out var p)
                            ? p : TicketPriority.Medium,
                Status = TicketStatus.Open,
                CreatedById = userId,
                CreatedDate = DateTime.UtcNow
            };

            await _repo.AddAsync(ticket);

            var readDto = new TicketReadDto
            {
                TicketId = ticket.TicketId,
                Title = ticket.Title,
                Description = ticket.Description,
                Priority = ticket.Priority.ToString(),
                Status = ticket.Status.ToString(),
                CreatedById = ticket.CreatedById,
                CreatedByName = ticket.CreatedBy?.FullName ?? string.Empty,
                AssignedToId = ticket.AssignedToId,
                AssignedToName = ticket.AssignedTo?.FullName ?? "Unassigned",
                CreatedDate = ticket.CreatedDate,
                UpdatedDate = ticket.UpdatedDate
            };

            return CreatedAtAction(nameof(GetById), new { id = ticket.TicketId }, readDto);
        }

        // ============================================================
        // PUT: api/tickets/{id}/assign/{agentId}
        // (Admin only)
        // ============================================================
        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}/assign/{agentId:int}")]
        public async Task<IActionResult> Assign(int id, int agentId)
        {
            var success = await _repo.AssignTicketAsync(id, agentId);
            if (!success) return NotFound("Ticket or agent not found.");
            return Ok("Ticket assigned successfully.");
        }

        // ============================================================
        // PUT: api/tickets/{id}/status/{status}
        // (Admin, Agent)
        // ============================================================
        [Authorize(Roles = "Admin,Agent")]
        [HttpPut("{id:int}/status/{status}")]
        public async Task<IActionResult> UpdateStatus(int id, string status)
        {
            if (!Enum.TryParse<TicketStatus>(status, true, out var newStatus))
                return BadRequest("Invalid status");

            var success = await _repo.UpdateStatusAsync(id, newStatus);
            if (!success) return NotFound("Ticket not found.");
            return Ok("Ticket status updated successfully.");
        }

        // ============================================================
        // DELETE: api/tickets/{id}
        // (Admin only)
        // ============================================================
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            await _repo.DeleteAsync(id);
            return NoContent();
        }


        // ============================================================
        // PUT: api/tickets/{id}/close
        // Allows Admin/Agent to close any ticket, or Customer (owner) to close their own ticket only when Resolved
        // ============================================================
        // PUT: api/tickets/{id}/close
        [HttpPut("{id:int}/close")]
        public async Task<IActionResult> CloseTicket(int id)
        {
            var role = User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
            var userId = GetUserIdFromClaims();
            if (userId == 0) return Unauthorized();

            var ticket = await _repo.GetByIdAsync(id);
            if (ticket == null) return NotFound("Ticket not found.");

            // Admins/Agents can close any ticket
            if (string.Equals(role, "Admin", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(role, "Agent", StringComparison.OrdinalIgnoreCase))
            {
                var ok = await _repo.UpdateStatusAsync(id, TicketStatus.Closed);
                if (!ok) return StatusCode(500, "Unable to close ticket.");
                return Ok("Ticket closed.");
            }

            // For customers: must be creator and ticket must be Resolved
            if (ticket.CreatedById != userId)
                return Forbid("Only the ticket owner may close this ticket.");

            if (ticket.Status != TicketStatus.Resolved)
                return Forbid("Ticket must be Resolved before it can be Closed by the owner.");

            var success = await _repo.UpdateStatusAsync(id, TicketStatus.Closed);
            if (!success) return StatusCode(500, "Unable to close ticket.");
            return Ok("Ticket closed by owner.");
        }
    }
}
