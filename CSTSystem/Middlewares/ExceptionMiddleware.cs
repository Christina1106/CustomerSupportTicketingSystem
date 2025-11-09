using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using CSTSystem.Exceptions;

namespace CSTSystem.Middlewares
{
    public class ExceptionMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<ExceptionMiddleware> _logger;
        private readonly IHostEnvironment _env;

        public ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger, IHostEnvironment env)
        {
            _next = next;
            _logger = logger;
            _env = env;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            try
            {
                await _next(context);
            }
            catch (Exception ex)
            {
                var traceId = context.TraceIdentifier;
                _logger.LogError(ex, "Unhandled exception (TraceId: {TraceId})", traceId);
                await HandleExceptionAsync(context, ex, traceId);
            }
        }

        private async Task HandleExceptionAsync(HttpContext context, Exception exception, string traceId)
        {
            context.Response.ContentType = "application/problem+json";

            int status = (int)HttpStatusCode.InternalServerError;
            string title = "An unexpected error occurred.";
            string detail = _env.IsDevelopment() ? exception.Message : "Please contact support with TraceId.";

            switch (exception)
            {
                case BadRequestException br:
                    status = StatusCodes.Status400BadRequest;
                    title = "Bad Request";
                    detail = br.Message;
                    break;
                case NotFoundException nf:
                    status = StatusCodes.Status404NotFound;
                    title = "Not Found";
                    detail = nf.Message;
                    break;
                case UnauthorizedAccessException _:
                    status = StatusCodes.Status401Unauthorized;
                    title = "Unauthorized";
                    detail = exception.Message;
                    break;

            }

            var problem = new
            {
                type = "about:blank",
                title,
                status,
                detail,
                traceId
            };

            context.Response.StatusCode = status;
            var options = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
            await context.Response.WriteAsync(JsonSerializer.Serialize(problem, options));
        }
    }
}
