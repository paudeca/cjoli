namespace cjoli.Server.Extensions
{
    public static class DateExtension
    {
        // the times of the matches are French times without zone, while the Azure server runs in UTC
        public static DateTime FrenchNow => TimeZoneInfo.ConvertTimeBySystemTimeZoneId(DateTime.UtcNow, "Europe/Paris");
    }
}
