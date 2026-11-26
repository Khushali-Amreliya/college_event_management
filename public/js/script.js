/* CampusConnect
   Concepts used: JSON (events.json), jQuery, DOM manipulation,
   event handling, form validation, and localStorage.
*/
$(document).ready(function () {
  let allEvents = [];
  let selectedEvent = null;
  let currentUser = JSON.parse(localStorage.getItem("campusCurrentUser") || "null");
  let myRegistrations = [];
  // Clear old localStorage-only demo sessions; this version uses JWT sessions.
  if (!CampusAPI.getToken() || (currentUser && currentUser.role === "admin")) {
    CampusAPI.clearSession();
    currentUser = null;
  }

  const authModal = new bootstrap.Modal(document.getElementById("authModal"));
  const eventModal = new bootstrap.Modal(document.getElementById("eventModal"));
  const registrationModal = new bootstrap.Modal(document.getElementById("registrationModal"));
  const toast = new bootstrap.Toast(document.getElementById("appToast"), { delay: 2800 });

  // Load events from the Express API and restore the signed-in account.
  CampusAPI.request({ url: "/api/events" })
    .done(function (data) {
      allEvents = data.events || [];
      renderEvents(allEvents);
      updateAuthNavigation();
      refreshMyRegistrations();
    })
    .fail(function (xhr) {
      $("#eventsContainer").html('<div class="col-12"><div class="alert alert-warning">Could not connect to CampusConnect backend. Start the Node.js server and open http://localhost:5000.</div></div>');
      $("#eventCount").text("Events unavailable");
    });

  function apiError(xhr, fallback) {
    return xhr.responseJSON && xhr.responseJSON.message ? xhr.responseJSON.message : fallback;
  }

  function refreshMyRegistrations() {
    if (!CampusAPI.getToken() || !currentUser) {
      myRegistrations = [];
      renderRegistrations();
      return;
    }
    CampusAPI.request({ url: "/api/registrations/mine" })
      .done(function (data) { myRegistrations = data.registrations || []; renderRegistrations(); })
      .fail(function () { myRegistrations = []; renderRegistrations(); });
  }

  function setAuthTab(tab) {
    const isSignup = tab === "signup";
    $("#loginForm").toggleClass("d-none", isSignup).removeClass("was-validated");
    $("#signupForm").toggleClass("d-none", !isSignup).removeClass("was-validated");
    $("#showLoginTab").toggleClass("active", !isSignup);
    $("#showSignupTab").toggleClass("active", isSignup);
    $("#authModalTitle").text(isSignup ? "Create your account" : "Welcome back");
  }

  function updateAuthNavigation() {
    if (currentUser) {
      $("#authNavItem, #signupNavItem").addClass("d-none");
      $("#welcomeNavItem, #logoutNavItem").removeClass("d-none");
      $("#welcomeText").text("Hi, " + currentUser.name.split(" ")[0]);
      $("#studentName").val(currentUser.name);
      $("#studentEmail").val(currentUser.email);
      $("#studentRoll").val(currentUser.rollNumber);
      $("#studentName, #studentEmail").prop("readonly", true);
    } else {
      $("#authNavItem, #signupNavItem").removeClass("d-none");
      $("#welcomeNavItem, #logoutNavItem").addClass("d-none");
      $("#studentName, #studentEmail, #studentRoll").val("").prop("readonly", false);
    }
  }

  $(document).on("click", "[data-auth-tab]", function () {
    setAuthTab($(this).attr("data-auth-tab"));
    authModal.show();
  });
  $("#showLoginTab").on("click", function () { setAuthTab("login"); });
  $("#showSignupTab").on("click", function () { setAuthTab("signup"); });

  $("#signupForm").on("submit", function (event) {
    event.preventDefault();
    const form = this;
    form.classList.add("was-validated");
    if (!form.checkValidity()) return;

    const password = $("#signupPassword").val();
    if (password !== $("#confirmPassword").val()) {
      showToast("Passwords do not match.");
      return;
    }

    CampusAPI.request({
      url: "/api/auth/register",
      method: "POST",
      data: {
        name: $("#signupName").val().trim(),
        rollNumber: $("#signupRoll").val().trim(),
        email: $("#signupEmail").val().trim().toLowerCase(),
        password: password
      }
    }).done(function (data) {
      CampusAPI.setSession(data);
      currentUser = data.user;
      updateAuthNavigation();
      refreshMyRegistrations();
      authModal.hide();
      form.reset();
      form.classList.remove("was-validated");
      showToast("Account created successfully. Welcome to CampusConnect!");
    }).fail(function (xhr) {
      showToast(apiError(xhr, "Could not create your account."));
    });
  });

  $("#loginForm").on("submit", function (event) {
    event.preventDefault();
    const form = this;
    form.classList.add("was-validated");
    if (!form.checkValidity()) return;

    CampusAPI.request({
      url: "/api/auth/login",
      method: "POST",
      data: {
        email: $("#loginEmail").val().trim().toLowerCase(),
        password: $("#loginPassword").val()
      }
    }).done(function (data) {
      if (data.user.role !== "student") {
        showToast("Please use the admin dashboard for this account.");
        return;
      }
      CampusAPI.setSession(data);
      currentUser = data.user;
      updateAuthNavigation();
      refreshMyRegistrations();
      authModal.hide();
      form.reset();
      form.classList.remove("was-validated");
      showToast("You are signed in successfully.");
    }).fail(function (xhr) {
      showToast(apiError(xhr, "Email or password is incorrect."));
    });
  });

  $("#logoutBtn").on("click", function () {
    CampusAPI.clearSession();
    currentUser = null;
    myRegistrations = [];
    updateAuthNavigation();
    renderRegistrations();
    showToast("You have been logged out.");
  });

  // Convert a date string into a readable format.
  function formatDate(dateString) {
    const date = new Date(dateString + "T00:00:00");
    return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  // Safely create event cards with DOM elements.
  function createEventCard(event) {
    const $column = $("<div>", { class: "col-md-6 col-xl-4" });
    const $card = $("<article>", { class: "event-card" });
    const $art = $("<div>", { class: "event-art " + event.category.toLowerCase() });
    $("<span>", { class: "event-date-tag", text: formatDate(event.date) }).appendTo($art);
    const $image = $("<img>", {
      src: event.image,
      alt: event.title,
      class: "event-card-image"
    });

    $image.appendTo($art);

    const $body = $("<div>", { class: "event-card-body" });
    $("<span>", { class: "category-pill", text: event.category }).appendTo($body);
    $("<h3>", { text: event.title }).appendTo($body);
    $("<p>", { text: event.description }).appendTo($body);

    const $meta = $("<div>", { class: "event-meta" });
    $("<span>", { text: "◷ " + event.time }).appendTo($meta);
    $("<span>", { text: "⌖ " + event.venue }).appendTo($meta);
    $body.append($meta);

    const $actions = $("<div>", { class: "event-card-actions" });
    $("<button>", {
      type: "button", class: "btn btn-details view-details",
      text: "View details", "data-event-id": event.id
    }).appendTo($actions);
    $("<button>", {
      type: "button", class: "btn btn-brand register-event",
      text: "Register", "data-event-id": event.id
    }).appendTo($actions);

    $body.append($actions);
    $card.append($art, $body);
    $column.append($card);
    return $column;
  }

  // DOM rendering: clear the old content and add matching event cards.
  function renderEvents(events) {
    const $container = $("#eventsContainer").empty();
    $("#eventCount").text(events.length + (events.length === 1 ? " event" : " events"));

    if (events.length === 0) {
      $("#noEvents").removeClass("d-none");
      return;
    }
    $("#noEvents").addClass("d-none");
    events.forEach(function (event) {
      $container.append(createEventCard(event));
    });
  }

  // Search, category filter and sorting are handled together.
  function applyFilters() {
    const searchText = $("#searchInput").val().trim().toLowerCase();
    const category = $("#categoryFilter").val();
    const sortBy = $("#sortFilter").val();

    let filtered = allEvents.filter(function (event) {
      const matchesText = event.title.toLowerCase().includes(searchText) ||
        event.description.toLowerCase().includes(searchText);
      const matchesCategory = category === "all" || event.category === category;
      return matchesText && matchesCategory;
    });

    if (sortBy === "date") {
      filtered.sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
    } else if (sortBy === "name") {
      filtered.sort(function (a, b) { return a.title.localeCompare(b.title); });
    }
    renderEvents(filtered);
  }

  $("#searchInput, #categoryFilter, #sortFilter").on("input change", applyFilters);

  $("#clearFilters").on("click", function () {
    $("#searchInput").val("");
    $("#categoryFilter").val("all");
    $("#sortFilter").val("default");
    applyFilters();
  });

  // Event delegation: works for cards created dynamically after JSON loading.
  $("#eventsContainer").on("click", ".view-details", function () {
    const eventId = Number($(this).attr("data-event-id"));
    selectedEvent = allEvents.find(function (event) { return event.id === eventId; });
    if (!selectedEvent) return;

    $("#modalIcon").text(selectedEvent.icon);
    $("#modalCategory").text(selectedEvent.category);
    $("#eventModalTitle").text(selectedEvent.title);
    $("#modalDescription").text(selectedEvent.description);
    $("#modalDate").text(formatDate(selectedEvent.date));
    $("#modalTime").text(selectedEvent.time);
    $("#modalVenue").text(selectedEvent.venue);
    $("#modalSeats").text(selectedEvent.seats);
    $("#modalRegisterBtn").attr("data-event-id", selectedEvent.id);
    eventModal.show();
  });

  $("#eventsContainer").on("click", ".register-event", function () {
    openRegistration(Number($(this).attr("data-event-id")));
  });

  $("#modalRegisterBtn").on("click", function () {
    const eventId = Number($(this).attr("data-event-id"));
    eventModal.hide();
    openRegistration(eventId);
  });

  function openRegistration(eventId) {
    if (!currentUser) {
      setAuthTab("login");
      authModal.show();
      showToast("Please sign in before registering for an event.");
      return;
    }
    selectedEvent = allEvents.find(function (event) { return event.id === eventId; });
    if (!selectedEvent) return;
    $("#registrationEventId").val(selectedEvent.id);
    $("#selectedEventName").text("You are registering for: " + selectedEvent.title);
    $("#registrationForm")[0].reset();
    $("#registrationForm").removeClass("was-validated");
    updateAuthNavigation();
    registrationModal.show();
  }

  // Save each registration in MongoDB through the protected API.
  $("#registrationForm").on("submit", function (event) {
    event.preventDefault();
    const form = this;
    form.classList.add("was-validated");
    if (!form.checkValidity()) return;

    const eventId = Number($("#registrationEventId").val());
    CampusAPI.request({ url: "/api/registrations", method: "POST", data: { eventId: eventId } })
      .done(function () {
        refreshMyRegistrations();
        registrationModal.hide();
        form.reset();
        form.classList.remove("was-validated");
        showToast("Registration successful! See you at the event.");
        $("#registrations")[0].scrollIntoView({ behavior: "smooth" });
      }).fail(function (xhr) {
        showToast(apiError(xhr, "Could not complete registration."));
      });
  });

  // Render the registrations saved in localStorage.
  function renderRegistrations() {
    const $container = $("#registrationsContainer").empty();
    const registrations = currentUser ? myRegistrations : [];

    if (!currentUser) {
      $container.append('<div class="col-12"><div class="no-registration"><div class="fs-2 mb-2">🔐</div><strong>Sign in to view your registrations</strong><p class="mb-0 mt-1">Create an account or sign in to manage your event registrations.</p></div></div>');
      return;
    }

    if (registrations.length === 0) {
      $container.append(
        '<div class="col-12"><div class="no-registration"><div class="fs-2 mb-2">🗓️</div><strong>No registrations yet</strong><p class="mb-0 mt-1">Explore the events above and register for one you like.</p></div></div>'
      );
      return;
    }

    registrations.forEach(function (item) {
      const $col = $("<div>", { class: "col-lg-6" });
      const $card = $("<div>", { class: "registration-card" });
      const eventInfo = allEvents.find(function (event) {
        return event.id === item.eventId;
      });

      const $image = $("<img>", {
        src: item.eventImage || (eventInfo ? eventInfo.image : "images/default-event.jpg"),
        alt: item.eventTitle,
        class: "registration-image"
      });

      $image.appendTo($card);
      const $details = $("<div>", { class: "flex-grow-1" });
      $("<h4>", { text: item.eventTitle }).appendTo($details);
      $("<p>", { text: item.name + " • " + item.rollNumber }).appendTo($details);
      $("<p>", { text: item.email }).appendTo($details);
      $("<button>", {
        type: "button", class: "remove-registration",
        text: "Remove", "data-registration-id": item.registrationId
      }).appendTo($card);
      $card.append($details);
      $col.append($card);
      $container.append($col);
    });
  }

  // Cancel the current student's registration through the API.
  $("#registrationsContainer").on("click", ".remove-registration", function () {
    const registrationId = $(this).attr("data-registration-id");
    CampusAPI.request({ url: "/api/registrations/" + registrationId, method: "DELETE" })
      .done(function () { refreshMyRegistrations(); showToast("Registration removed."); })
      .fail(function (xhr) { showToast(apiError(xhr, "Could not remove registration.")); });
  });

  function showToast(message) {
    $("#toastMessage").text(message);
    toast.show();
  }

  // Close the mobile navigation after selecting a section.
  $(".navbar-nav .nav-link").on("click", function () {
    $(".navbar-collapse").collapse("hide");
  });
});
