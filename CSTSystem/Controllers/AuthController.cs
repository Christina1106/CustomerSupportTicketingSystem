using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using CSTSystem.DTOs;
using CSTSystem.DTOs.Auth;
using CSTSystem.Models;
using CSTSystem.Repositories;
using Microsoft.AspNetCore.Authorization;

namespace CSTSystem.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IUserRepository _userRepo;
        private readonly IConfiguration _config;

        public AuthController(IUserRepository userRepo, IConfiguration config)
        {
            _userRepo = userRepo;
            _config = config;
        }

        // POST: api/auth/register
        [AllowAnonymous]
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] UserCreateDto dto)
        {
            if (dto == null) return BadRequest("Invalid payload");

            var existing = await _userRepo.GetByEmailAsync(dto.Email);
            if (existing != null) return Conflict("Email already registered");

            var user = new User
            {
                FullName = dto.FullName,
                Email = dto.Email,
                Password = HashPassword(dto.Password),
                Role = Enum.TryParse<UserRole>(dto.Role, true, out var r) ? r : UserRole.Customer,
                IsActive = true
            };

            // Use repository to add & persist
            var saved = await _userRepo.AddAsync(user);

            // Return saved user id and name in response for quick verification
            return Ok(new { message = "User registered successfully", userId = saved.UserId, fullName = saved.FullName });
        }


        // POST: api/auth/login
        [AllowAnonymous]
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            var user = await _userRepo.GetByEmailAsync(dto.Email);
            if (user == null || !VerifyPassword(dto.Password, user.Password))
                return Unauthorized("Invalid credentials");

            if (!user.IsActive)
                return Unauthorized("User is inactive");

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()),
                new Claim(ClaimTypes.Name, user.FullName),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Role, user.Role.ToString())
            };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            int expiresMinutes = 60;
            if (int.TryParse(_config["Jwt:ExpiresMinutes"], out var m)) expiresMinutes = m;
            var expires = DateTime.UtcNow.AddMinutes(expiresMinutes);

            var token = new JwtSecurityToken(
                issuer: _config["Jwt:Issuer"],
                audience: _config["Jwt:Audience"],
                claims: claims,
                expires: expires,
                signingCredentials: creds
            );

            return Ok(new
            {
                token = new JwtSecurityTokenHandler().WriteToken(token),
                expiresAt = expires,
                role = user.Role.ToString(),
                name = user.FullName,
                userId = user.UserId
            });
        }

        #region Helpers
        private static string HashPassword(string password)
        {
            using var sha = SHA256.Create();
            return Convert.ToBase64String(sha.ComputeHash(Encoding.UTF8.GetBytes(password)));
        }

        private static bool VerifyPassword(string entered, string storedHash)
            => HashPassword(entered) == storedHash;
        #endregion
    }
}
