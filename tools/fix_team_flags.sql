-- The MySQL dump was exported in utf8 (3 bytes): each flag was replaced by '??'.
-- Puts back the flags of the teams. Run with sqlcmd -f 65001; can be run again safely.
SET XACT_ABORT ON;

UPDATE d SET Name = f.Flag
FROM TeamData d
JOIN Team t ON t.Id = d.TeamId
JOIN Tourneys y ON y.Id = d.TourneyId
JOIN (VALUES
    (N'Amiens', N'🇫🇷'), (N'Caen', N'🇫🇷'), (N'Cergy', N'🇫🇷'), (N'Chamonix', N'🇫🇷'),
    (N'Champigny', N'🇫🇷'), (N'Dunkerque', N'🇫🇷'), (N'Evry Viry', N'🇫🇷'), (N'Lyon Blanc', N'🇫🇷'),
    (N'Lyon Bleu', N'🇫🇷'), (N'Lyon Rouge', N'🇫🇷'), (N'Meudon', N'🇫🇷'), (N'Mont-Blanc', N'🇫🇷'),
    (N'Roanne', N'🇫🇷'), (N'Rouen', N'🇫🇷'), (N'Toulouse', N'🇫🇷'), (N'Wasquehal', N'🇫🇷'),
    (N'Genève', N'🇨🇭'), (N'La Chaux-de-fonds', N'🇨🇭'),
    (N'Stuttgart', N'🇩🇪'), (N'Iserlohn', N'🇩🇪'),
    (N'Den Bosch', N'🇳🇱'), (N'Luxembourg', N'🇱🇺'), (N'Guildford', N'🇬🇧'), (N'Miami', N'🇺🇸'),
    (N'Turku', N'🇫🇮'), (N'Berounští', N'🇨🇿'), (N'Bratislava', N'🇸🇰')
) f (Team, Flag) ON f.Team = t.Name
WHERE d.Name = N'??' AND y.Uid IN ('nordcup25', 'nordcup26', 'lyon2025', 'orleans26');

-- must be empty
SELECT y.Uid, t.Name FROM TeamData d
JOIN Team t ON t.Id = d.TeamId
JOIN Tourneys y ON y.Id = d.TourneyId
WHERE d.Name = N'??';
