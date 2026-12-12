
/* =========================================
   PREDICTA
   FOOTBALL INTELLIGENCE ENGINE
   Match Analytics + Club Intelligence
========================================= */

const API_BASE = "/api";
const COMPETITION = "PL";
const MATCH_LIMIT = 10;

// =========================================
// HTML ELEMENTS
// =========================================

const homeSelect = document.getElementById("homeTeam");
const awaySelect = document.getElementById("awayTeam");
const analyzeButton = document.getElementById("analyzeButton");
const results = document.getElementById("results");
const statusLabel = document.querySelector(".selector-label");

const clubSearch = document.getElementById("clubSearch");
const clubDirectoryResults =
    document.getElementById("clubDirectoryResults");

const clubProfile = document.getElementById("clubProfile");

// =========================================
// DATA STORAGE
// =========================================

let teams = [];
const matchCache = new Map();
let searchTimer = null;
let currentSearchId = 0;

// =========================================
// API REQUEST FUNCTION
// =========================================

async function apiRequest(endpoint) {

    const response = await fetch(`${API_BASE}${endpoint}`);

    if (!response.ok) {

        let message = `Request failed: ${response.status}`;

        try {
            const error = await response.json();
            message = error.error || message;
        } catch (error) {}

        throw new Error(message);
    }

    return response.json();
}

// =========================================
// LOAD PREMIER LEAGUE CLUBS
// =========================================

async function loadTeams() {

    try {

        statusLabel.textContent = "LOADING CLUBS...";
        analyzeButton.disabled = true;

        const data = await apiRequest(
            `/teams?competition=${COMPETITION}`
        );

        if (!data.teams || data.teams.length === 0) {
            throw new Error("No clubs were returned by the API.");
        }

        teams = data.teams;

        populateSelectors();

        renderClubDirectory(teams);

        statusLabel.textContent =
            `${teams.length} CLUBS AVAILABLE`;

        analyzeButton.disabled = false;

    } catch (error) {

        console.error("TEAM LOADING ERROR:", error);

        statusLabel.textContent = "DATA LOADING FAILED";

        clubDirectoryResults.textContent =
            "Unable to load clubs. Please try again.";

        analyzeButton.disabled = true;

    }
}

// =========================================
// SEARCHABLE MATCH SELECTORS
// =========================================

function initializeSearchableSelectors() {

    function makeSearchable(select, placeholder) {

        if (select.dataset.searchReady === "true") return;

        select.dataset.searchReady = "true";

        const wrapper = document.createElement("div");
        wrapper.className = "club-search-wrapper";

        const input = document.createElement("input");

        input.type = "text";
        input.className = "club-search-input";
        input.placeholder = placeholder;
        input.autocomplete = "off";

        const dropdown = document.createElement("div");
        dropdown.className = "club-search-dropdown";

        select.parentElement.insertBefore(wrapper, select);

        wrapper.appendChild(input);
        wrapper.appendChild(dropdown);

        select.style.display = "none";

        function updateInput() {

            const selected = teams.find(
                team => String(team.id) === select.value
            );

            input.value = selected
                ? selected.shortName || selected.name
                : "";
        }

        function closeDropdown() {
            dropdown.classList.remove("active");
        }

        function showResults(search = "") {

            dropdown.innerHTML = "";

            const query = search.trim().toLowerCase();

            const filteredTeams = teams.filter(team => {

                const name = (team.name || "").toLowerCase();
                const shortName =
                    (team.shortName || "").toLowerCase();

                return name.includes(query) ||
                    shortName.includes(query);
            });

            if (filteredTeams.length === 0) {

                const empty = document.createElement("div");

                empty.className = "club-search-empty";
                empty.textContent = "No club found";

                dropdown.appendChild(empty);

            } else {

                filteredTeams.forEach(team => {

                    const option = document.createElement("button");

                    option.type = "button";
                    option.className = "club-search-option";

                    if (String(team.id) === select.value) {
                        option.classList.add("selected");
                    }

                    option.textContent =
                        team.shortName || team.name;

                    option.addEventListener("pointerdown", event => {

                        event.preventDefault();

                        select.value = team.id;

                        select.dispatchEvent(
                            new Event("change", {
                                bubbles: true
                            })
                        );

                        updateInput();
                        closeDropdown();

                    });

                    dropdown.appendChild(option);

                });
            }

            dropdown.classList.add("active");
        }

        input.addEventListener("focus", () => {
            showResults(input.value);
        });

        input.addEventListener("input", () => {
            showResults(input.value);
        });

        input.addEventListener("keydown", event => {

            if (event.key === "Escape") {
                closeDropdown();
                input.blur();
            }

        });

        document.addEventListener("click", event => {

            if (!wrapper.contains(event.target)) {
                closeDropdown();
            }

        });

        select.addEventListener("change", updateInput);

        updateInput();
    }

    makeSearchable(homeSelect, "Search home club...");
    makeSearchable(awaySelect, "Search away club...");
}

// =========================================
// POPULATE MATCH SELECTORS
// =========================================

function populateSelectors() {

    homeSelect.innerHTML = "";
    awaySelect.innerHTML = "";

    teams.forEach(team => {

        const homeOption = document.createElement("option");

        homeOption.value = team.id;
        homeOption.textContent =
            team.shortName || team.name;

        homeSelect.appendChild(homeOption);

        const awayOption = document.createElement("option");

        awayOption.value = team.id;
        awayOption.textContent =
            team.shortName || team.name;

        awaySelect.appendChild(awayOption);

    });

    if (teams.length > 1) {
        homeSelect.value = teams[0].id;
        awaySelect.value = teams[1].id;
    }

    initializeSearchableSelectors();
}

// =========================================
// PREVENT SAME CLUB SELECTION
// =========================================

homeSelect.addEventListener("change", () => {

    if (homeSelect.value === awaySelect.value) {

        const alternative = teams.find(
            team => String(team.id) !== homeSelect.value
        );

        if (alternative) {
            awaySelect.value = alternative.id;
            awaySelect.dispatchEvent(new Event("change"));
        }
    }
});

awaySelect.addEventListener("change", () => {

    if (awaySelect.value === homeSelect.value) {

        const alternative = teams.find(
            team => String(team.id) !== awaySelect.value
        );

        if (alternative) {
            homeSelect.value = alternative.id;
            homeSelect.dispatchEvent(new Event("change"));
        }
    }
});

// =========================================
// CLUB DIRECTORY SEARCH INTERFACE
// =========================================

function renderClubDirectory(clubList) {

    clubDirectoryResults.innerHTML = "";

    if (!clubList || clubList.length === 0) {

        const empty = document.createElement("p");

        empty.className = "club-empty";
        empty.textContent = "No clubs found.";

        clubDirectoryResults.appendChild(empty);

        return;
    }

    clubList.forEach(team => {

        const card = document.createElement("button");

        card.type = "button";
        card.className = "club-directory-card";

        if (team.crest) {

            const crest = document.createElement("img");

            crest.src = team.crest;
            crest.alt = `${team.name} crest`;
            crest.className = "club-card-crest";

            crest.onerror = () => {
                crest.style.display = "none";
            };

            card.appendChild(crest);
        }

        const details = document.createElement("div");

        details.className = "club-card-details";

        const name = document.createElement("strong");

        name.textContent = team.name || team.shortName;

        const country = document.createElement("span");

        country.textContent =
            team.area?.name || "Country unavailable";

        const competitions = document.createElement("small");

        const competitionNames = (
            team.runningCompetitions || []
        ).map(item => item.name);

        competitions.textContent =
            competitionNames.length
                ? competitionNames.join(" • ")
                : "Competition information unavailable";

        details.appendChild(name);
        details.appendChild(country);
        details.appendChild(competitions);

        card.appendChild(details);

        const arrow = document.createElement("span");

        arrow.className = "club-card-arrow";
        arrow.textContent = "→";

        card.appendChild(arrow);

        card.addEventListener("click", () => {
            loadClubProfile(team.id);
        });

        clubDirectoryResults.appendChild(card);

    });
}

// =========================================
// SEARCH STATUS
// =========================================

function showSearchMessage(message) {

    clubDirectoryResults.innerHTML = "";

    const element = document.createElement("p");

    element.className = "club-empty";
    element.textContent = message;

    clubDirectoryResults.appendChild(element);
}

// =========================================
// GLOBAL-STYLE CLUB SEARCH
// =========================================

async function searchClubs(query) {

    const searchId = ++currentSearchId;

    if (query.length < 2) {

        renderClubDirectory(teams);

        return;
    }

    showSearchMessage("Searching football database...");

    try {

        const data = await apiRequest(
            `/teams/search?q=${encodeURIComponent(query)}`
        );

        // Ignore an older response if a newer search was made.
        if (searchId !== currentSearchId) return;

        renderClubDirectory(data.teams || []);

    } catch (error) {

        if (searchId !== currentSearchId) return;

        console.error("CLUB SEARCH ERROR:", error);

        showSearchMessage(
            "Search unavailable: " + error.message
        );

    }
}

clubSearch.addEventListener("input", () => {

    const query = clubSearch.value.trim();

    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
        searchClubs(query);
    }, 350);

});

// =========================================
// FORMAT DATE
// =========================================

function formatMatchDate(date) {

    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString(
        undefined,
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );
}

// =========================================
// LOAD CLUB PROFILE
// =========================================

async function loadClubProfile(teamId) {

    clubProfile.classList.remove("hidden");

    clubProfile.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    document.getElementById("profileName").textContent =
        "Loading club...";

    document.getElementById("profileSquad").textContent =
        "Loading squad...";

    document.getElementById("profileRecentMatches").textContent =
        "Loading recent matches...";

    document.getElementById("profileUpcomingMatches").textContent =
        "Loading upcoming matches...";

    try {

        const [team, matchData, upcomingData] = await Promise.all([

            apiRequest(`/teams/${teamId}`),

            apiRequest(`/teams/${teamId}/matches`),

            apiRequest(
                `/matches/upcoming?competition=${COMPETITION}`
            )

        ]);

        displayClubInformation(team);

        displayClubSquad(team.squad || []);

        displayClubRecentMatches(
            team,
            matchData.matches || []
        );

        displayClubUpcomingMatches(
            team,
            upcomingData.matches || []
        );

    } catch (error) {

        console.error("CLUB PROFILE ERROR:", error);

        document.getElementById("profileName").textContent =
            "Unable to load profile";

        document.getElementById("profileSquad").textContent =
            error.message;

        document.getElementById("profileRecentMatches").textContent =
            "Unable to load recent matches.";

        document.getElementById("profileUpcomingMatches").textContent =
            "Unable to load upcoming matches.";

    }
}

// =========================================
// DISPLAY CLUB INFORMATION
// =========================================

function displayClubInformation(team) {

    const crest = document.getElementById("profileCrest");

    crest.src = team.crest || "";
    crest.alt = `${team.name || "Club"} crest`;

    crest.style.display = team.crest ? "block" : "none";

    crest.onerror = () => {
        crest.style.display = "none";
    };

    document.getElementById("profileName").textContent =
        team.name || "Unknown club";

    document.getElementById("profileCountry").textContent =
        team.area?.name || "Country unavailable";

    document.getElementById("profileStadium").textContent =
        team.venue || "Unavailable";

    document.getElementById("profileFounded").textContent =
        team.founded || "Unavailable";

    document.getElementById("profileColours").textContent =
        team.clubColors || "Unavailable";

    document.getElementById("profileWebsite").textContent =
        team.website || "Unavailable";
}

// =========================================
// DISPLAY CLUB SQUAD
// =========================================

function displayClubSquad(squad) {

    const container = document.getElementById("profileSquad");

    container.innerHTML = "";

    if (!squad || squad.length === 0) {

        container.textContent =
            "Squad information is unavailable.";

        return;
    }

    squad.forEach(player => {

        const card = document.createElement("div");

        card.className = "profile-player";

        const name = document.createElement("strong");

        name.textContent = player.name || "Unknown player";

        const position = document.createElement("span");

        position.textContent =
            player.position || "Position unavailable";

        const nationality = document.createElement("small");

        nationality.textContent =
            player.nationality || "Nationality unavailable";

        card.appendChild(name);
        card.appendChild(position);
        card.appendChild(nationality);

        container.appendChild(card);

    });
}

// =========================================
// DISPLAY RECENT MATCHES
// =========================================

function displayClubRecentMatches(team, matches) {

    const container =
        document.getElementById("profileRecentMatches");

    container.innerHTML = "";

    const recent = matches
        .filter(match => {

            return (
                match.status === "FINISHED" &&
                match.competition?.code === COMPETITION &&
                match.score?.fullTime?.home != null &&
                match.score?.fullTime?.away != null
            );

        })
        .sort((a, b) => {
            return new Date(b.utcDate) - new Date(a.utcDate);
        })
        .slice(0, 5);

    if (recent.length === 0) {

        container.textContent =
            "No recent match records available.";

        return;
    }

    recent.forEach(match => {

        const card = document.createElement("div");

        card.className = "profile-match-card";

        const date = document.createElement("small");

        date.textContent = formatMatchDate(match.utcDate);

        const fixture = document.createElement("strong");

        fixture.textContent =
            `${match.homeTeam.name} ${match.score.fullTime.home} - ` +
            `${match.score.fullTime.away} ${match.awayTeam.name}`;

        const competition = document.createElement("span");

        competition.textContent =
            match.competition?.name || "Competition unavailable";

        card.appendChild(date);
        card.appendChild(fixture);
        card.appendChild(competition);

        container.appendChild(card);

    });
}

// =========================================
// DISPLAY UPCOMING MATCHES
// =========================================

function displayClubUpcomingMatches(team, matches) {

    const container =
        document.getElementById("profileUpcomingMatches");

    container.innerHTML = "";

    const upcoming = matches
        .filter(match => {

            return (
                match.status === "SCHEDULED" &&
                match.competition?.code === COMPETITION &&
                (
                    match.homeTeam.id === team.id ||
                    match.awayTeam.id === team.id
                )
            );

        })
        .sort((a, b) => {
            return new Date(a.utcDate) - new Date(b.utcDate);
        })
        .slice(0, 5);

    if (upcoming.length === 0) {

        container.textContent =
            "No upcoming fixtures available.";

        return;
    }

    upcoming.forEach(match => {

        const card = document.createElement("div");

        card.className = "profile-match-card";

        const date = document.createElement("small");

        date.textContent = formatMatchDate(match.utcDate);

        const fixture = document.createElement("strong");

        fixture.textContent =
            `${match.homeTeam.name} vs ${match.awayTeam.name}`;

        const competition = document.createElement("span");

        competition.textContent =
            match.competition?.name || "Competition unavailable";

        card.appendChild(date);
        card.appendChild(fixture);
        card.appendChild(competition);

        container.appendChild(card);

    });
}

// =========================================
// GET CLUB'S COMPLETED MATCHES
// =========================================

async function getTeamMatches(teamId) {

    const cacheKey = `${teamId}-${COMPETITION}`;

    if (matchCache.has(cacheKey)) {
        return matchCache.get(cacheKey);
    }

    const data = await apiRequest(
        `/teams/${teamId}/matches`
    );

    if (!data.matches) {
        throw new Error("The API did not return match records.");
    }

    const matches = data.matches
        .filter(match => {

            return (
                match.status === "FINISHED" &&
                match.competition?.code === COMPETITION &&
                match.score?.fullTime?.home != null &&
                match.score?.fullTime?.away != null
            );

        })
        .sort((a, b) => {
            return new Date(a.utcDate) - new Date(b.utcDate);
        });

    matchCache.set(cacheKey, matches);

    return matches;
}

// =========================================
// CALCULATE CLUB STATISTICS
// =========================================

function calculateTeamStatistics(team, matches) {

    let wins = 0;
    let draws = 0;
    let losses = 0;

    let goalsScored = 0;
    let goalsConceded = 0;

    const form = [];

    matches.forEach(match => {

        const homeGoals = match.score.fullTime.home;
        const awayGoals = match.score.fullTime.away;

        const isHome = match.homeTeam.id === team.id;
        const isAway = match.awayTeam.id === team.id;

        if (!isHome && !isAway) return;

        const scored = isHome ? homeGoals : awayGoals;
        const conceded = isHome ? awayGoals : homeGoals;

        goalsScored += scored;
        goalsConceded += conceded;

        if (scored > conceded) {

            wins++;
            form.push("W");

        } else if (scored === conceded) {

            draws++;
            form.push("D");

        } else {

            losses++;
            form.push("L");

        }

    });

    const played = wins + draws + losses;

    if (played === 0) {

        throw new Error(
            `No completed ${COMPETITION} matches found for ${team.name}.`
        );

    }

    return {

        id: team.id,
        name: team.shortName || team.name,
        crest: team.crest,

        played,
        wins,
        draws,
        losses,

        goalsScored,
        goalsConceded,

        goalsScoredAverage: goalsScored / played,
        goalsConcededAverage: goalsConceded / played,

        form: form.slice(-5)

    };
}

// =========================================
// EXPECTED GOALS
// =========================================

function calculateExpectedGoals(home, away) {

    let homeGoals = (
        home.goalsScoredAverage +
        away.goalsConcededAverage
    ) / 2;

    let awayGoals = (
        away.goalsScoredAverage +
        home.goalsConcededAverage
    ) / 2;

    homeGoals += 0.15;

    homeGoals = Math.max(0.2, Math.min(4.0, homeGoals));

    awayGoals = Math.max(0.2, Math.min(4.0, awayGoals));

    return {
        home: homeGoals,
        away: awayGoals
    };
}

// =========================================
// POISSON PROBABILITY
// =========================================

function factorial(number) {

    let result = 1;

    for (let i = 2; i <= number; i++) {
        result *= i;
    }

    return result;
}

function poissonProbability(goals, expectedGoals) {

    return (
        Math.exp(-expectedGoals) *
        Math.pow(expectedGoals, goals) /
        factorial(goals)
    );
}

// =========================================
// CALCULATE MATCH PROBABILITIES
// =========================================

function calculateProbabilities(homeGoals, awayGoals) {

    let homeWin = 0;
    let draw = 0;
    let awayWin = 0;

    const maximumGoals = 10;

    for (let home = 0; home <= maximumGoals; home++) {

        for (let away = 0; away <= maximumGoals; away++) {

            const probability =
                poissonProbability(home, homeGoals) *
                poissonProbability(away, awayGoals);

            if (home > away) {

                homeWin += probability;

            } else if (home === away) {

                draw += probability;

            } else {

                awayWin += probability;

            }
        }
    }

    const total = homeWin + draw + awayWin;

    return {

        home: Math.round((homeWin / total) * 100),
        draw: Math.round((draw / total) * 100),
        away: Math.round((awayWin / total) * 100)

    };
}

// =========================================
// DISPLAY RECENT FORM
// =========================================

function displayForm(container, form) {

    container.innerHTML = "";

    if (form.length === 0) {

        container.textContent = "No recent form available.";

        return;
    }

    form.forEach(result => {

        const box = document.createElement("div");

        box.classList.add("form-box");

        box.textContent = result;

        if (result === "W") box.classList.add("win");
        if (result === "D") box.classList.add("draw");
        if (result === "L") box.classList.add("loss");

        container.appendChild(box);

    });
}

// =========================================
// GENERATE KEY FACTORS
// =========================================

function generateFactors(home, away, expectedGoals) {

    const factors = document.getElementById("factors");

    factors.innerHTML = "";

    const items = [

        {
            title: "RECENT PERFORMANCE",
            text:
                `${home.name}: ${home.wins} wins, ${home.draws} draws ` +
                `and ${home.losses} losses. ${away.name}: ${away.wins} wins, ` +
                `${away.draws} draws and ${away.losses} losses.`
        },

        {
            title: "ATTACKING RECORD",
            text:
                `${home.name} averages ${home.goalsScoredAverage.toFixed(2)} ` +
                `goals per match. ${away.name} averages ` +
                `${away.goalsScoredAverage.toFixed(2)}.`
        },

        {
            title: "DEFENSIVE RECORD",
            text:
                `${home.name} concedes ${home.goalsConcededAverage.toFixed(2)} ` +
                `goals per match. ${away.name} concedes ` +
                `${away.goalsConcededAverage.toFixed(2)}.`
        },

        {
            title: "EXPECTED GOALS",
            text:
                `The model estimates ${expectedGoals.home.toFixed(2)} goals ` +
                `for ${home.name} and ${expectedGoals.away.toFixed(2)} for ${away.name}.`
        }

    ];

    items.forEach((item, index) => {

        const element = document.createElement("div");

        element.className = "factor";

        const number = document.createElement("span");

        number.className = "factor-number";
        number.textContent = `0${index + 1}`;

        const heading = document.createElement("strong");

        heading.textContent = item.title;

        const paragraph = document.createElement("p");

        paragraph.textContent = item.text;

        element.appendChild(number);
        element.appendChild(heading);
        element.appendChild(paragraph);

        factors.appendChild(element);

    });
}

// =========================================
// GENERATE STATISTICAL REPORT
// =========================================

function generateReport(home, away, probabilities, expectedGoals) {

    const report = document.getElementById("reportText");

    let outcome;

    if (
        probabilities.home > probabilities.away &&
        probabilities.home > probabilities.draw
    ) {

        outcome =
            `${home.name} has the highest estimated probability`;

    } else if (
        probabilities.away > probabilities.home &&
        probabilities.away > probabilities.draw
    ) {

        outcome =
            `${away.name} has the highest estimated probability`;

    } else {

        outcome =
            "A draw has the highest estimated probability";

    }

    report.textContent =

        `${outcome}. ` +
        `The estimated result probabilities are ` +
        `${probabilities.home}% home win, ` +
        `${probabilities.draw}% draw and ` +
        `${probabilities.away}% away win. ` +
        `The model uses the clubs' last ` +
        `${home.played} and ${away.played} completed league matches, ` +
        `including goals scored and conceded. ` +
        `These are model estimates, not guaranteed outcomes.`;
}

// =========================================
// DISPLAY MATCH RESULTS
// =========================================

function displayResults(homeTeam, awayTeam, home, away, expectedGoals, probabilities) {

    results.classList.remove("hidden");

    document.getElementById("matchTitle").textContent =
        `${home.name} vs ${away.name}`;

    document.getElementById("homeName").textContent = home.name;
    document.getElementById("awayName").textContent = away.name;

    document.getElementById("formHomeName").textContent = home.name;
    document.getElementById("formAwayName").textContent = away.name;

    document.getElementById("homeProbability").textContent =
        `${probabilities.home}%`;

    document.getElementById("drawProbability").textContent =
        `${probabilities.draw}%`;

    document.getElementById("awayProbability").textContent =
        `${probabilities.away}%`;

    document.getElementById("homeBar").style.width =
        `${probabilities.home}%`;

    document.getElementById("drawBar").style.width =
        `${probabilities.draw}%`;

    document.getElementById("awayBar").style.width =
        `${probabilities.away}%`;

    document.getElementById("expectedGoals").textContent =
        `${expectedGoals.home.toFixed(2)} — ${expectedGoals.away.toFixed(2)}`;

    document.getElementById("homeForm").textContent =
        home.form.join(" ") || "Unavailable";

    document.getElementById("awayForm").textContent =
        away.form.join(" ") || "Unavailable";

    displayForm(
        document.getElementById("homeFormBoxes"),
        home.form
    );

    displayForm(
        document.getElementById("awayFormBoxes"),
        away.form
    );

    const confidenceLabel = document.querySelector(
        ".stats-grid .stat:last-child span"
    );

    if (confidenceLabel) {
        confidenceLabel.textContent = "DATA COVERAGE";
    }

    const coverage = Math.round(

        (
            Math.min(home.played, MATCH_LIMIT) +
            Math.min(away.played, MATCH_LIMIT)
        ) / (MATCH_LIMIT * 2) * 100

    );

    document.getElementById("confidence").textContent =
        `${coverage}%`;

    generateFactors(home, away, expectedGoals);

    generateReport(home, away, probabilities, expectedGoals);

    document.querySelector(".analysis-time").textContent =
        `UPDATED ${new Date().toLocaleString()}`;

    results.scrollIntoView({
        behavior: "smooth"
    });
}

// =========================================
// ANALYZE MATCH
// =========================================

async function analyzeMatch() {

    const homeId = Number(homeSelect.value);
    const awayId = Number(awaySelect.value);

    if (!homeId || !awayId) {
        alert("Please select two clubs.");
        return;
    }

    if (homeId === awayId) {
        alert("Please select two different clubs.");
        return;
    }

    const homeTeam = teams.find(team => team.id === homeId);
    const awayTeam = teams.find(team => team.id === awayId);

    if (!homeTeam || !awayTeam) {
        alert("Unable to find the selected clubs.");
        return;
    }

    const originalButtonText = analyzeButton.innerHTML;

    try {

        analyzeButton.disabled = true;
        analyzeButton.textContent = "ANALYZING...";

        const [homeMatches, awayMatches] = await Promise.all([
            getTeamMatches(homeId),
            getTeamMatches(awayId)
        ]);

        const home = calculateTeamStatistics(homeTeam, homeMatches);
        const away = calculateTeamStatistics(awayTeam, awayMatches);

        const expectedGoals = calculateExpectedGoals(home, away);

        const probabilities = calculateProbabilities(
            expectedGoals.home,
            expectedGoals.away
        );

        displayResults(
            homeTeam,
            awayTeam,
            home,
            away,
            expectedGoals,
            probabilities
        );

    } catch (error) {

        console.error("ANALYSIS ERROR:", error);

        alert(
            "Unable to analyze this match.\n\n" +
            error.message
        );

    } finally {

        analyzeButton.disabled = false;
        analyzeButton.innerHTML = originalButtonText;

    }
}

// =========================================
// ANALYZE BUTTON
// =========================================

analyzeButton.addEventListener("click", analyzeMatch);

// =========================================
// START PREDICTA
// =========================================

loadTeams();

// =========================================
// PREDICTA COMPETITION CENTRE
// =========================================

const competitionSearch =
    document.getElementById("competitionSearch");

const competitionSelect =
    document.getElementById("competitionSelect");

const competitionEmblem =
    document.getElementById("competitionEmblem");

const competitionCountry =
    document.getElementById("competitionCountry");

const competitionName =
    document.getElementById("competitionName");

const competitionSeason =
    document.getElementById("competitionSeason");

const competitionType =
    document.getElementById("competitionType");

const competitionMatchday =
    document.getElementById("competitionMatchday");

const competitionStart =
    document.getElementById("competitionStart");

const competitionEnd =
    document.getElementById("competitionEnd");

const standingsSeasonLabel =
    document.getElementById("standingsSeasonLabel");

const standingsTableBody =
    document.getElementById("standingsTableBody");

const fixturesCount =
    document.getElementById("fixturesCount");

const fixturesList =
    document.getElementById("fixturesList");

const resultsCount =
    document.getElementById("resultsCount");

const competitionResultsList =
    document.getElementById("competitionResultsList");

const competitionStatus =
    document.getElementById("competitionStatus");

const standingsPanel =
    document.getElementById("standingsPanel");

const fixturesPanel =
    document.getElementById("fixturesPanel");

const resultsPanel =
    document.getElementById("resultsPanel");

let availableCompetitions = [];
let selectedCompetition = "PL";
let competitionSearchTimer = null;


// =========================================
// COMPETITION STATUS MESSAGE
// =========================================

function setCompetitionStatus(message) {

    if (competitionStatus) {
        competitionStatus.textContent = message;
    }
}


// =========================================
// FORMAT COMPETITION DATES
// =========================================

function formatCompetitionDate(date) {

    if (!date) return "Unavailable";

    return new Date(date).toLocaleDateString(
        undefined,
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );
}


// =========================================
// FORMAT MATCH DATE AND TIME
// =========================================

function formatCompetitionMatchDate(date) {

    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString(
        undefined,
        {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
    );
}


// =========================================
// LOAD AVAILABLE COMPETITIONS
// =========================================

async function loadCompetitions() {

    if (!competitionSelect) return;

    setCompetitionStatus("LOADING COMPETITIONS...");

    try {

        const data = await apiRequest("/competitions");

        availableCompetitions = data.competitions || [];

        if (availableCompetitions.length === 0) {
            throw new Error("No competitions were returned.");
        }

        populateCompetitionSelector();

        competitionSelect.value = selectedCompetition;

        if (!competitionSelect.value) {
            selectedCompetition =
                availableCompetitions[0].code;

            competitionSelect.value = selectedCompetition;
        }

        setCompetitionStatus(
            `${availableCompetitions.length} COMPETITIONS FOUND`
        );

        await loadCompetitionCentre(selectedCompetition);

    } catch (error) {

        console.error("COMPETITION LOADING ERROR:", error);

        setCompetitionStatus(
            "COMPETITION DATA UNAVAILABLE: " + error.message
        );

    }
}


// =========================================
// POPULATE COMPETITION SELECTOR
// =========================================

function populateCompetitionSelector(search = "") {

    if (!competitionSelect) return;

    const query = search.trim().toLowerCase();

    const filtered = availableCompetitions.filter(competition => {

        const name = (competition.name || "").toLowerCase();

        const code = (competition.code || "").toLowerCase();

        const country = (
            competition.area?.name || ""
        ).toLowerCase();

        return (
            name.includes(query) ||
            code.includes(query) ||
            country.includes(query)
        );

    });

    competitionSelect.innerHTML = "";

    filtered.forEach(competition => {

        const option = document.createElement("option");

        option.value = competition.code;

        option.textContent =
            `${competition.name} (${competition.code})`;

        competitionSelect.appendChild(option);

    });

    if (
        filtered.some(item => item.code === selectedCompetition)
    ) {
        competitionSelect.value = selectedCompetition;
    }

    if (filtered.length === 0) {

        const option = document.createElement("option");

        option.value = "";
        option.textContent = "No competitions found";

        competitionSelect.appendChild(option);

    }
}


// =========================================
// COMPETITION SEARCH
// =========================================

if (competitionSearch) {

    competitionSearch.addEventListener("input", () => {

        clearTimeout(competitionSearchTimer);

        competitionSearchTimer = setTimeout(() => {

            populateCompetitionSelector(
                competitionSearch.value
            );

        }, 200);

    });

}


// =========================================
// COMPETITION SELECTOR CHANGE
// =========================================

if (competitionSelect) {

    competitionSelect.addEventListener("change", async () => {

        const code = competitionSelect.value;

        if (!code) return;

        selectedCompetition = code;

        await loadCompetitionCentre(code);

    });

}


// =========================================
// LOAD COMPETITION CENTRE
// =========================================

async function loadCompetitionCentre(code) {

    selectedCompetition = code;

    const competition = availableCompetitions.find(
        item => item.code === code
    );

    if (!competition) return;

    displayCompetitionInformation(competition);

    setCompetitionStatus(
        `LOADING ${competition.name.toUpperCase()} DATA...`
    );

    // Load each section independently.
    // One failed request will not stop the others.

    await Promise.allSettled([

        loadCompetitionStandings(code),

        loadCompetitionFixtures(code),

        loadCompetitionResults(code)

    ]);

    setCompetitionStatus(
        `${competition.name.toUpperCase()} DATA REQUESTS COMPLETED`
    );

}


// =========================================
// DISPLAY COMPETITION INFORMATION
// =========================================

function displayCompetitionInformation(competition) {

    const season = competition.currentSeason || {};

    if (competitionEmblem) {

        if (competition.emblem) {

            competitionEmblem.src = competition.emblem;
            competitionEmblem.style.display = "block";

            competitionEmblem.onerror = () => {
                competitionEmblem.style.display = "none";
            };

        } else {

            competitionEmblem.removeAttribute("src");
            competitionEmblem.style.display = "none";

        }

    }

    if (competitionName) {
        competitionName.textContent =
            competition.name || "Unknown competition";
    }

    if (competitionCountry) {
        competitionCountry.textContent =
            competition.area?.name || "Country unavailable";
    }

    if (competitionType) {
        competitionType.textContent =
            competition.type || "Competition";
    }

    if (competitionSeason) {

        competitionSeason.textContent =
            season.startDate && season.endDate
                ? `${season.startDate} – ${season.endDate}`
                : "Season information unavailable";

    }

    if (competitionMatchday) {

        competitionMatchday.textContent =
            season.currentMatchday != null
                ? `MATCHDAY ${season.currentMatchday}`
                : "MATCHDAY UNAVAILABLE";

    }

    if (competitionStart) {
        competitionStart.textContent =
            formatCompetitionDate(season.startDate);
    }

    if (competitionEnd) {
        competitionEnd.textContent =
            formatCompetitionDate(season.endDate);
    }

    if (standingsSeasonLabel) {

        standingsSeasonLabel.textContent =
            season.startDate && season.endDate
                ? `${season.startDate} – ${season.endDate}`
                : "Current season";

    }

}


// =========================================
// LOAD COMPETITION STANDINGS
// =========================================

async function loadCompetitionStandings(code) {

    if (!standingsTableBody) return;

    standingsTableBody.innerHTML = "";

    const loadingRow = document.createElement("tr");
    const loadingCell = document.createElement("td");

    loadingCell.colSpan = 10;
    loadingCell.textContent = "Loading league standings...";

    loadingRow.appendChild(loadingCell);
    standingsTableBody.appendChild(loadingRow);

    try {

        const data = await apiRequest(
            `/standings?competition=${encodeURIComponent(code)}`
        );

        const standings = data.standings || [];

        const totalTable = standings.find(
            item => item.type === "TOTAL"
        ) || standings[0];

        const table = totalTable?.table || [];

        if (table.length === 0) {
            throw new Error("No standings are available for this competition.");
        }

        standingsTableBody.innerHTML = "";

        table.forEach(team => {

            const row = document.createElement("tr");

            const values = [
                team.position ?? "-",
                team.team?.name || "Unknown club",
                team.playedGames ?? "-",
                team.won ?? "-",
                team.draw ?? "-",
                team.lost ?? "-",
                team.goalsFor ?? "-",
                team.goalsAgainst ?? "-",
                team.goalDifference ?? "-",
                team.points ?? "-"
            ];

            values.forEach((value, index) => {

                const cell = document.createElement("td");

                if (index === 1) {

                    const wrapper = document.createElement("div");

                    wrapper.className = "standing-team";

                    if (team.team?.crest) {

                        const image = document.createElement("img");

                        image.src = team.team.crest;
                        image.alt = "";
                        image.className = "standing-crest";

                        image.onerror = () => {
                            image.style.display = "none";
                        };

                        wrapper.appendChild(image);

                    }

                    const name = document.createElement("span");

                    name.textContent = value;

                    wrapper.appendChild(name);
                    cell.appendChild(wrapper);

                } else {

                    cell.textContent = value;

                }

                row.appendChild(cell);

            });

            standingsTableBody.appendChild(row);

        });

    } catch (error) {

        console.error("STANDINGS ERROR:", error);

        standingsTableBody.innerHTML = "";

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 10;

        cell.textContent =
            "Standings unavailable: " + error.message;

        row.appendChild(cell);
        standingsTableBody.appendChild(row);

    }

}


// =========================================
// CREATE FIXTURE / RESULT CARD
// =========================================

function createCompetitionMatchCard(match, isFinished = false) {

    const card = document.createElement("div");

    card.className = isFinished
        ? "competition-match-card competition-result-card"
        : "competition-match-card competition-fixture-card";

    const date = document.createElement("small");

    date.className = "competition-match-date";

    date.textContent =
        formatCompetitionMatchDate(match.utcDate);

    const teamsRow = document.createElement("div");

    teamsRow.className = "competition-match-teams";

    const home = document.createElement("strong");

    home.textContent =
        match.homeTeam?.name || "Home team";

    const score = document.createElement("span");

    score.className = "competition-match-score";

    if (isFinished) {

        score.textContent =
            `${match.score?.fullTime?.home ?? "-"} - ` +
            `${match.score?.fullTime?.away ?? "-"}`;

    } else {

        score.textContent = "VS";

    }

    const away = document.createElement("strong");

    away.textContent =
        match.awayTeam?.name || "Away team";

    teamsRow.appendChild(home);
    teamsRow.appendChild(score);
    teamsRow.appendChild(away);

    const meta = document.createElement("small");

    meta.className = "competition-match-meta";

    const matchday = match.matchday
        ? `Matchday ${match.matchday}`
        : "Matchday unavailable";

    meta.textContent =
        `${match.competition?.name || "Competition"} • ${matchday}`;

    card.appendChild(date);
    card.appendChild(teamsRow);
    card.appendChild(meta);

    return card;

}


// =========================================
// LOAD UPCOMING COMPETITION FIXTURES
// =========================================

async function loadCompetitionFixtures(code) {

    if (!fixturesList) return;

    fixturesList.innerHTML = "";

    try {

        const data = await apiRequest(
            `/matches/upcoming?competition=${encodeURIComponent(code)}`
        );

        const matches = (data.matches || [])
            .filter(match => match.status === "SCHEDULED")
            .sort((a, b) => {
                return new Date(a.utcDate) - new Date(b.utcDate);
            });

        if (fixturesCount) {
            fixturesCount.textContent = matches.length;
        }

        if (matches.length === 0) {

            fixturesList.textContent =
                "No upcoming fixtures are available.";

            return;

        }

        matches.forEach(match => {

            fixturesList.appendChild(
                createCompetitionMatchCard(match, false)
            );

        });

    } catch (error) {

        console.error("FIXTURES ERROR:", error);

        if (fixturesCount) {
            fixturesCount.textContent = "—";
        }

        fixturesList.textContent =
            "Fixtures unavailable: " + error.message;

    }

}


// =========================================
// LOAD RECENT COMPETITION RESULTS
// =========================================

async function loadCompetitionResults(code) {

    if (!competitionResultsList) return;

    competitionResultsList.innerHTML = "";

    try {

        const data = await apiRequest(
            `/matches/recent?competition=${encodeURIComponent(code)}`
        );

        const matches = (data.matches || [])
            .filter(match => {

                return (
                    match.status === "FINISHED" &&
                    match.score?.fullTime?.home != null &&
                    match.score?.fullTime?.away != null
                );

            })
            .sort((a, b) => {
                return new Date(b.utcDate) - new Date(a.utcDate);
            });

        if (resultsCount) {
            resultsCount.textContent = matches.length;
        }

        if (matches.length === 0) {

            competitionResultsList.textContent =
                "No recent results are available.";

            return;

        }

        matches.forEach(match => {

            competitionResultsList.appendChild(
                createCompetitionMatchCard(match, true)
            );

        });

    } catch (error) {

        console.error("RESULTS ERROR:", error);

        if (resultsCount) {
            resultsCount.textContent = "—";
        }

        competitionResultsList.textContent =
            "Results unavailable: " + error.message;

    }

}


// =========================================
// COMPETITION CENTRE TABS
// =========================================

function activateCompetitionTab(tabName) {

    const panels = {
        standings: standingsPanel,
        fixtures: fixturesPanel,
        results: resultsPanel
    };

    Object.entries(panels).forEach(([name, panel]) => {

        if (!panel) return;

        const active = name === tabName;

        panel.classList.toggle("active", active);
        panel.hidden = !active;

    });

    document.querySelectorAll(
        "[data-competition-tab]"
    ).forEach(button => {

        const active =
            button.dataset.competitionTab === tabName;

        button.classList.toggle("active", active);

        button.setAttribute(
            "aria-selected",
            String(active)
        );

    });

}


document.querySelectorAll(
    "[data-competition-tab]"
).forEach(button => {

    button.addEventListener("click", () => {

        activateCompetitionTab(
            button.dataset.competitionTab
        );

    });

});


// =========================================
// START COMPETITION CENTRE
// =========================================

loadCompetitions();
