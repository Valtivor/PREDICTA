
/* =========================================
   PREDICTA
   FOOTBALL INTELLIGENCE ENGINE
   MAIN SERVER
========================================= */

require("dotenv").config();

const express = require("express");
const path = require("path");

const {

    getCompetitions,
    getUpcomingMatches,
    getRecentMatches,
    getStandings,
    getTeams,

    searchTeams,
    getTeam,
    getTeamMatches

} = require("./footballApi");

const app = express();

const PORT = process.env.PORT || 3000;

// =========================================
// MIDDLEWARE
// =========================================

app.use(express.json());

app.use(express.static(__dirname));

// =========================================
// HOME PAGE
// =========================================

app.get("/", (req, res) => {

    res.sendFile(
        path.join(__dirname, "index.html")
    );

});

// =========================================
// COMPETITIONS
// =========================================

app.get("/api/competitions", async (req, res) => {

    try {

        const data = await getCompetitions();

        res.json(data);

    } catch (error) {

        console.error("COMPETITIONS ERROR:", error);

        res.status(500).json({
            error: error.message
        });

    }

});

// =========================================
// UPCOMING MATCHES
// =========================================

app.get("/api/matches/upcoming", async (req, res) => {

    try {

        const competition =
            req.query.competition || "PL";

        const data = await getUpcomingMatches(competition);

        res.json(data);

    } catch (error) {

        console.error("UPCOMING MATCHES ERROR:", error);

        res.status(500).json({
            error: error.message
        });

    }

});

// =========================================
// RECENT MATCHES
// =========================================

app.get("/api/matches/recent", async (req, res) => {

    try {

        const competition =
            req.query.competition || "PL";

        const data = await getRecentMatches(competition);

        res.json(data);

    } catch (error) {

        console.error("RECENT MATCHES ERROR:", error);

        res.status(500).json({
            error: error.message
        });

    }

});

// =========================================
// COMPETITION STANDINGS
// =========================================

app.get("/api/standings", async (req, res) => {

    try {

        const competition =
            req.query.competition || "PL";

        const data = await getStandings(competition);

        res.json(data);

    } catch (error) {

        console.error("STANDINGS ERROR:", error);

        res.status(500).json({
            error: error.message
        });

    }

});

// =========================================
// COMPETITION CLUBS
// =========================================

app.get("/api/teams", async (req, res) => {

    try {

        const competition =
            req.query.competition || "PL";

        const data = await getTeams(competition);

        res.json(data);

    } catch (error) {

        console.error("TEAMS ERROR:", error);

        res.status(500).json({
            error: error.message
        });

    }

});

// =========================================
// GLOBAL CLUB SEARCH
// =========================================

app.get("/api/teams/search", async (req, res) => {

    try {

        const query = String(req.query.q || "").trim();

        if (query.length < 2) {

            return res.status(400).json({

                error: "Search must contain at least 2 characters."

            });

        }

        const data = await searchTeams(query);

        res.json(data);

    } catch (error) {

        console.error("GLOBAL SEARCH ERROR:", error);

        res.status(500).json({
            error: error.message
        });

    }

});

// =========================================
// CLUB PROFILE INFORMATION
// =========================================

app.get("/api/teams/:id", async (req, res) => {

    try {

        const data = await getTeam(req.params.id);

        res.json(data);

    } catch (error) {

        console.error("CLUB PROFILE ERROR:", error);

        res.status(500).json({
            error: error.message
        });

    }

});

// =========================================
// CLUB MATCHES
// Supports multiple competitions.
// Example:
// /api/teams/86/matches?competitions=PD,CL
// =========================================

app.get("/api/teams/:id/matches", async (req, res) => {

    try {

        const competitions =
            req.query.competitions || "PL";

        const data = await getTeamMatches(

            req.params.id,

            competitions

        );

        res.json(data);

    } catch (error) {

        console.error("CLUB MATCHES ERROR:", error);

        res.status(500).json({
            error: error.message
        });

    }

});

// =========================================
// UNKNOWN API ROUTE
// =========================================

app.use("/api", (req, res) => {

    res.status(404).json({

        error: "The requested API endpoint does not exist."

    });

});

// =========================================
// SERVER ERROR HANDLER
// =========================================

app.use((error, req, res, next) => {

    console.error("SERVER ERROR:", error);

    res.status(500).json({

        error: "An unexpected server error occurred."

    });

});

// =========================================
// START SERVER
// =========================================

app.listen(PORT, () => {

    console.log("");

    console.log("=================================");
    console.log("       PREDICTA IS RUNNING");
    console.log("=================================");

    console.log(`http://localhost:${PORT}`);

    console.log("");

});
