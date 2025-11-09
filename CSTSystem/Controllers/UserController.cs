using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using CSTSystem.DTOs;
using CSTSystem.Models;
using CSTSystem.Repositories;

namespace CSTSystem.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class UsersController : ControllerBase
    {
        private readonly IUserRepository _repo;

        public UsersController(IUserRepository repo)
        {
            _repo = repo;
        }

        // GET: api/users (Admin only)
        [Authorize(Roles = "Admin")]
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var users = await _repo.GetAllAsync();
            var result = users.Select(u => new UserReadDto
            {
                UserId = u.UserId,
                FullName = u.FullName,
                Email = u.Email,
                Role = u.Role.ToString(),
                IsActive = u.IsActive
            });
            return Ok(result);
        }

        // GET: api/users/{id}
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var role = User.FindFirstValue(ClaimTypes.Role);
            var currentUserId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            if (!string.Equals(role, "Admin", StringComparison.OrdinalIgnoreCase) && id != currentUserId)
                return Forbid();

            var user = await _repo.GetByIdAsync(id);
            if (user == null) return NotFound();

            return Ok(new UserReadDto
            {
                UserId = user.UserId,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role.ToString(),
                IsActive = user.IsActive
            });
        }

        // POST: api/users (Admin only)
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] UserCreateDto dto)
        {
            if (dto == null) return BadRequest();

            var existing = await _repo.GetByEmailAsync(dto.Email);
            if (existing != null) return Conflict("Email already exists.");

            var user = new User
            {
                FullName = dto.FullName,
                Email = dto.Email,
                Password = HashPassword(dto.Password),
                Role = Enum.TryParse<UserRole>(dto.Role, true, out var r) ? r : UserRole.Customer,
                IsActive = true
            };

            await _repo.AddAsync(user);
            return Ok("User created successfully");
        }

        // PUT: api/users/{id}
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UserUpdateDto dto)
        {
            var user = await _repo.GetByIdAsync(id);
            if (user == null) return NotFound();

            var role = User.FindFirstValue(ClaimTypes.Role);
            var currentUserId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            if (!string.Equals(role, "Admin", StringComparison.OrdinalIgnoreCase) && id != currentUserId)
                return Forbid();

            if (!string.IsNullOrWhiteSpace(dto.FullName)) user.FullName = dto.FullName;
            if (!string.IsNullOrWhiteSpace(dto.Email)) user.Email = dto.Email;

            if (!string.IsNullOrWhiteSpace(dto.Role) && string.Equals(role, "Admin", StringComparison.OrdinalIgnoreCase))
                if (Enum.TryParse<UserRole>(dto.Role, true, out var newRole)) user.Role = newRole;

            if (dto.IsActive.HasValue && string.Equals(role, "Admin", StringComparison.OrdinalIgnoreCase))
                user.IsActive = dto.IsActive.Value;

            await _repo.UpdateAsync(user);
            return NoContent();
        }

        // DELETE: api/users/{id} (Admin only)
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            await _repo.DeleteAsync(id);
            return NoContent();
        }

        private static string HashPassword(string password)
        {
            using var sha256 = SHA256.Create();
            return Convert.ToBase64String(sha256.ComputeHash(Encoding.UTF8.GetBytes(password)));
        }
    }
}
