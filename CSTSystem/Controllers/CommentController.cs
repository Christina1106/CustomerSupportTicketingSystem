using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using CSTSystem.DTOs;
using CSTSystem.Models;
using CSTSystem.Repositories;

namespace CSTSystem.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class CommentsController : ControllerBase
    {
        private readonly ICommentRepository _repo;

        public CommentsController(ICommentRepository repo)
        {
            _repo = repo;
        }

        // 👇 Helper method to safely extract user ID from JWT token
        private int GetUserIdFromClaims()
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(claim, out var id) ? id : 0;
        }

        // ============================================================
        // GET: api/comments/ticket/{ticketId}
        // ============================================================
        [HttpGet("ticket/{ticketId:int}")]
        public async Task<IActionResult> GetByTicket(int ticketId)
        {
            var comments = await _repo.GetByTicketAsync(ticketId);

            var result = comments.Select(c => new CommentReadDto
            {
                CommentId = c.CommentId,
                TicketId = c.TicketId,
                UserId = c.UserId,
                UserName = c.User?.FullName ?? string.Empty,
                Message = c.Message,
                CreatedDate = c.CreatedDate
            });

            return Ok(result);
        }

        // ============================================================
        // POST: api/comments
        // ============================================================
        [HttpPost]
        public async Task<IActionResult> Add([FromBody] CommentCreateDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.Message))
                return BadRequest("Invalid comment");

            var userId = GetUserIdFromClaims();
            if (userId == 0) return Unauthorized();

            var comment = new Comment
            {
                TicketId = dto.TicketId,
                UserId = userId,
                Message = dto.Message,
                CreatedDate = DateTime.UtcNow
            };

            var saved = await _repo.AddAsync(comment);

            // return 201 Created response
            return CreatedAtAction(nameof(GetByTicket), new { ticketId = saved.TicketId }, new
            {
                saved.CommentId,
                saved.TicketId,
                saved.UserId,
                saved.Message,
                saved.CreatedDate
            });
        }

        // ============================================================
        // DELETE: api/comments/{id}
        // ============================================================
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var role = User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
            var userId = GetUserIdFromClaims();
            if (userId == 0) return Unauthorized();

            // ✅ Use the repository method you already added
            var comment = await _repo.GetByIdAsync(id);
            if (comment == null) return NotFound();

            // Only Admin or comment creator can delete
            if (!string.Equals(role, "Admin", StringComparison.OrdinalIgnoreCase)
                && comment.UserId != userId)
                return Forbid();

            await _repo.DeleteAsync(id);
            return NoContent();
        }
    }
}
