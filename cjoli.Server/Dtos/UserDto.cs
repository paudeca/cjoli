namespace cjoli.Server.Dtos
{
    public class UserDto
    {
        public int Id { get; set; }
        public string? Login { get; set; }
        public string? Password { get; set; }
        // only to change the password
        public string? CurrentPassword { get; set; }
        public string? Role { get; set; }
        public List<UserConfigDto>? Configs { get; set; }
    }
}
