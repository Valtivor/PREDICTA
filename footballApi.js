
/* =========================================
   PREDICTA
   FOOTBALL INTELLIGENCE ENGINE
   FOOTBALL DATA API CONNECTION
========================================= */

require("dotenv").config();

const API_URL = "https://api.football-data.org/v4";
const API_TOKEN = process.env.FOOTBALL_API_TOKEN;

// =========================================
// CACHE
// =========================================

let globalTeamsCache = null;
let globalTeamsCacheTime = 0;

const CACHE_DURATION = 10 * 60 * 1000;

// =========================================
// MAIN API REQUEST FUNCTION
// =========================================

async function footballRequest(endpoint) {
    if (!API_TOKEN) {
        throw new Error(
            "Football API key is missing. Check your .env file."
        );
    }

    const url = `${API_URL}${endpoint}`;

    try {
        const response = await fetch(url, {
            method: "GET",
            headers: {
                "X-Auth-Token": API_TOKEN,
                "Content-Type": "application/json"
            }
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            const message =
                data.message ||
                data.error ||
                `Football API error: ${response.status}`;

            throw new Error(message);
        }

        return data;

    } catch (error) {
        console.error("FOOTBALL API ERROR:", error.message);
        throw error;
    }
}

// =========================================
// GET AVAILABLE COMPETITIONS
// =========================================

async function getCompetitions() {
    return await footballRequest("/competitions/");
}

// =========================================
// GET UPCOMING MATCHES
// =========================================

async function getUpcomingMatches(competition = "PL") {
    const params = new URLSearchParams({
        competitions: competition,
        status: "SCHEDULED"
    });

    return await footballRequest(`/matches?${params.toString()}`);
}

// =========================================
// GET RECENT COMPLETED MATCHES
// =========================================

async function getRecentMatches(competition = "PL") {
    const params = new URLSearchParams({
        competitions: competition,
        status: "FINISHED",
        limit: "10"
    });

    return await footballRequest(`/matches?${params.toString()}`);
}

// =========================================
// GET COMPETITION STANDINGS
// =========================================

async function getStandings(competition = "PL") {
    return await footballRequest(
        `/competitions/${encodeURIComponent(competition)}/standings`
    );
}

// =========================================
// GET TEAMS FROM ONE COMPETITION
// =========================================

async function getTeams(competition = "PL") {
    return await footballRequest(
        `/competitions/${encodeURIComponent(competition)}/teams`
    );
}

// =========================================
// LOAD TEAMS ACROSS AVAILABLE COMPETITIONS
// =========================================

async function loadGlobalTeams() {
    const now = Date.now();

    // Use cached teams if the cache is still valid.
    if (
        globalTeamsCache &&
        now - globalTeamsCacheTime < CACHE_DURATION
    ) {
        return globalTeamsCache;
    }

    // Get available competitions.
    const competitionData = await getCompetitions();

    const competitions = competitionData.competitions || [];

    if (competitions.length === 0) {
        globalTeamsCache = [];
        globalTeamsCacheTime = now;
        return globalTeamsCache;
    }

    // Request teams from each available competition.
    const results = await Promise.allSettled(
        competitions.map(async (competition) => {
            const data = await getTeams(competition.code);

            return {
                competition,
                teams: data.teams || []
            };
        })
    );

    const teamsMap = new Map();

    results.forEach((result) => {
        if (result.status !== "fulfilled") {
            return;
        }

        const { competition, teams } = result.value;

        teams.forEach((team) => {
            if (!team.id) {
                return;
            }

            if (!teamsMap.has(team.id)) {
                teamsMap.set(team.id, {
                    ...team,
                    runningCompetitions: []
                });
            }

            const existingTeam = teamsMap.get(team.id);

            const alreadyAdded = existingTeam.runningCompetitions.some(
                (item) => item.code === competition.code
            );

            if (!alreadyAdded) {
                existingTeam.runningCompetitions.push({
                    id: competition.id,
                    name: competition.name,
                    code: competition.code,
                    type: competition.type,
                    emblem: competition.emblem,
                    area: competition.area
                });
            }
        });
    });

    globalTeamsCache = Array.from(teamsMap.values());

    globalTeamsCacheTime = now;

    console.log(
        `PREDICTA GLOBAL CLUB DATABASE: ${globalTeamsCache.length} teams loaded`
    );

    return globalTeamsCache;
}

// =========================================
// SEARCH CLUBS GLOBALLY
// =========================================

async function searchTeams(searchTerm) {
    if (!searchTerm || searchTerm.trim().length < 2) {
        return {
            count: 0,
            teams: []
        };
    }

    const teams = await loadGlobalTeams();

    const query = searchTerm.trim().toLowerCase();

    const filteredTeams = teams.filter((team) => {
        const name = (team.name || "").toLowerCase();
        const shortName = (team.shortName || "").toLowerCase();
        const tla = (team.tla || "").toLowerCase();

        return (
            name.includes(query) ||
            shortName.includes(query) ||
            tla.includes(query)
        );
    });

    return {
        count: filteredTeams.length,
        teams: filteredTeams
    };
}

// =========================================
// GET ONE CLUB PROFILE
// =========================================

async function getTeam(teamId) {
    if (!teamId) {
        throw new Error("A team ID is required.");
    }

    return await footballRequest(
        `/teams/${encodeURIComponent(teamId)}`
    );
}

// =========================================
// GET CLUB MATCHES
// =========================================

async function getTeamMatches(teamId, competitions = "PL") {
    if (!teamId) {
        throw new Error("A team ID is required.");
    }

    const params = new URLSearchParams({
        status: "FINISHED",
        limit: "10"
    });

    if (competitions) {
        params.set("competitions", competitions);
    }

    return await footballRequest(
        `/teams/${encodeURIComponent(teamId)}/matches?${params.toString()}`
    );
}

// =========================================
// EXPORT FUNCTIONS
// =========================================

module.exports = {
    footballRequest,
    getCompetitions,
    getUpcomingMatches,
    getRecentMatches,
    getStandings,
    getTeams,
    loadGlobalTeams,
    searchTeams,
    getTeam,
    getTeamMatches
};

// =========================================
// PREDICTA FOOTBALL API READY
// =========================================

console.log("PREDICTA FOOTBALL API MODULE LOADED");
