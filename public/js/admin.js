$(function () {
  const $login = $("#adminLogin");
  const $app = $("#adminApp");
  const editor = new bootstrap.Modal(document.getElementById("eventEditor"));
  const toast = new bootstrap.Toast(document.getElementById("adminToast"), { delay: 2500 });
  let events = [];
  let registrations = [];
  let students = [];

  function apiError(xhr, fallback) {
    return xhr.responseJSON && xhr.responseJSON.message ? xhr.responseJSON.message : fallback;
  }
  function showToast(message) {
    $("#adminToastMessage").text(message);
    toast.show();
  }
  function showApp() {
    $login.addClass("d-none");
    $app.removeClass("d-none");
    loadData();
  }

  $("#adminLoginForm").on("submit", function (e) {
    e.preventDefault();
    const form = this;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    CampusAPI.request({
      url: "/api/auth/login",
      method: "POST",
      data: { email: $("#adminUsername").val().trim().toLowerCase(), password: $("#adminPassword").val() }
    }).done(function (data) {
      if (data.user.role !== "admin") {
        $("#loginError").text("This account does not have administrator access.").removeClass("d-none");
        return;
      }
      CampusAPI.setSession(data);
      showApp();
    }).fail(function (xhr) {
      $("#loginError").text(apiError(xhr, "Incorrect admin email or password.")).removeClass("d-none");
    });
  });

  function loadData() {
    const token = CampusAPI.getToken();
    if (!token) { $app.addClass("d-none"); $login.removeClass("d-none"); return; }
    $.when(
      CampusAPI.request({ url: "/api/events" }),
      CampusAPI.request({ url: "/api/registrations" }),
      CampusAPI.request({ url: "/api/admin/students" }),
      CampusAPI.request({ url: "/api/admin/stats" })
    ).done(function (eventResult, registrationResult, studentResult, statsResult) {
      events = eventResult[0].events || [];
      registrations = registrationResult[0].registrations || [];
      students = studentResult[0].students || [];
      const stats = statsResult[0];
      renderAll(stats);
    }).fail(function (xhr) {
      if (xhr.status === 401 || xhr.status === 403) {
        CampusAPI.clearSession();
        $app.addClass("d-none");
        $login.removeClass("d-none");
      }
      showToast(apiError(xhr, "Could not load dashboard data."));
    });
  }

  function dateText(value) {
    if (!value) return "—";
    return new Date(value + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }
  function safe(value) { return $("<span>").text(value == null ? "" : String(value)).html(); }
  function renderAll(stats) {
    $("#totalEvents").text(stats.totalEvents);
    $("#totalRegistrations").text(stats.totalRegistrations);
    $("#totalStudents").text(stats.totalStudents);
    $("#registrationCount").text(registrations.length + (registrations.length === 1 ? " registration" : " registrations"));
    $("#studentCount").text(students.length + (students.length === 1 ? " student" : " students"));
    renderEvents();
    renderRegistrations();
    renderStudents();
    renderRecent();
  }
  function eventCell(item) {
    return '<div class="table-event"><img src="' + safe(item.image) + '" alt=""><span><strong>' + safe(item.title) + '</strong><small>' + safe(item.time) + '</small></span></div>';
  }
  function renderEvents() {
    const $body = $("#eventsTable").empty();
    $("#eventsEmpty").toggleClass("d-none", events.length > 0);
    events.forEach(function (item) {
      const $row = $("<tr>");
      $row.append($("<td>").html(eventCell(item)));
      $row.append($("<td>").html('<span class="category-tag">' + safe(item.category) + '</span>'));
      $row.append($("<td>").text(dateText(item.date)));
      $row.append($("<td>").text(item.venue));
      const $actions = $("<td>");
      $("<button>", { class: "action-btn", title: "Edit event", html: '<i class="bi bi-pencil"></i>' }).on("click", function () { openEditor(item); }).appendTo($actions);
      $("<button>", { class: "action-btn delete", title: "Delete event", html: '<i class="bi bi-trash"></i>' }).on("click", function () { deleteEvent(item._id); }).appendTo($actions);
      $row.append($actions);
      $body.append($row);
    });
  }
  function renderRegistrations() {
    const $body = $("#registrationsTable").empty();
    $("#registrationsEmpty").toggleClass("d-none", registrations.length > 0);
    registrations.forEach(function (item) {
      const $row = $("<tr>");
      $row.append($("<td>").text(item.name || "—"));
      $row.append($("<td>").text(item.email || "—"));
      $row.append($("<td>").text(item.rollNumber || "—"));
      $row.append($("<td>").text(item.eventTitle || "College Event"));
      $row.append($("<td>").text(item.registeredOn ? new Date(item.registeredOn).toLocaleDateString("en-IN") : "—"));
      const $action = $("<td>");
      $("<button>", { class: "action-btn delete", title: "Remove registration", html: '<i class="bi bi-trash"></i>' }).on("click", function () {
        if (!confirm("Remove this student registration?")) return;
        CampusAPI.request({ url: "/api/registrations/" + item.registrationId, method: "DELETE" })
          .done(function () { loadData(); showToast("Registration removed."); })
          .fail(function (xhr) { showToast(apiError(xhr, "Could not remove registration.")); });
      }).appendTo($action);
      $row.append($action);
      $body.append($row);
    });
  }
  function renderStudents() {
    const $body = $("#studentsTable").empty();
    $("#studentsEmpty").toggleClass("d-none", students.length > 0);
    students.forEach(function (student) {
      const $row = $("<tr>");
      $row.append($("<td>").text(student.name || "—"));
      $row.append($("<td>").text(student.email || "—"));
      $row.append($("<td>").text(student.rollNumber || "—"));
      $row.append($("<td>").text(student.registrationCount || 0));
      $body.append($row);
    });
  }
  function renderRecent() {
    const recent = registrations.slice(0, 5);
    const $body = $("#recentTable").empty();
    $("#recentEmpty").toggleClass("d-none", recent.length > 0);
    recent.forEach(function (item) {
      const $row = $("<tr>");
      $row.append($("<td>").text(item.name || "—"));
      $row.append($("<td>").text(item.eventTitle || "College Event"));
      $row.append($("<td>").text(item.rollNumber || "—"));
      $row.append($("<td>").text(item.registeredOn ? new Date(item.registeredOn).toLocaleDateString("en-IN") : "—"));
      $body.append($row);
    });
  }
  function openEditor(item) {
    $("#eventForm")[0].reset();
    if (item) {
      $("#editorTitle").text("Edit Event");
      $("#editEventId").val(item._id);
      $("#eventTitle").val(item.title);
      $("#eventCategory").val(item.category);
      $("#eventDate").val(item.date);
      $("#eventTime").val(item.time);
      $("#eventVenue").val(item.venue);
      $("#eventSeats").val(item.seats);
      $("#eventImage").val(item.image);
      $("#eventDescription").val(item.description);
    } else {
      $("#editorTitle").text("Add New Event");
      $("#editEventId").val("");
    }
    editor.show();
  }
  $("#addEventBtn").on("click", function () { openEditor(null); });
  $("#eventForm").on("submit", function (e) {
    e.preventDefault();
    if (!this.checkValidity()) { this.reportValidity(); return; }
    const id = $("#editEventId").val();
    const data = {
      title: $("#eventTitle").val().trim(),
      category: $("#eventCategory").val(),
      date: $("#eventDate").val(),
      time: $("#eventTime").val().trim(),
      venue: $("#eventVenue").val().trim(),
      seats: $("#eventSeats").val().trim(),
      image: $("#eventImage").val().trim(),
      description: $("#eventDescription").val().trim()
    };
    CampusAPI.request({ url: id ? "/api/events/" + id : "/api/events", method: id ? "PUT" : "POST", data: data })
      .done(function () { editor.hide(); loadData(); showToast(id ? "Event updated successfully." : "New event added successfully."); })
      .fail(function (xhr) { showToast(apiError(xhr, "Could not save event.")); });
  });
  function deleteEvent(id) {
    if (!confirm("Are you sure you want to delete this event?")) return;
    CampusAPI.request({ url: "/api/events/" + id, method: "DELETE" })
      .done(function () { loadData(); showToast("Event deleted."); })
      .fail(function (xhr) { showToast(apiError(xhr, "Could not delete event.")); });
  }

  function switchSection(name) {
    $(".admin-section").removeClass("active");
    $("#section-" + name).addClass("active");
    $(".side-link[data-section]").removeClass("active");
    $('.side-link[data-section="' + name + '"]').addClass("active");
    const titles = { overview: "Dashboard Overview", events: "Manage Events", registrations: "Student Registrations", students: "Student Management" };
    $("#pageTitle").text(titles[name] || "Dashboard");
    $("#sidebar").removeClass("open");
  }
  $(".side-link[data-section]").on("click", function () { switchSection($(this).data("section")); });
  $("[data-go]").on("click", function () { switchSection($(this).data("go")); });
  $("#menuToggle").on("click", function () { $("#sidebar").toggleClass("open"); });
  $("#adminLogout").on("click", function () {
    CampusAPI.clearSession();
    window.location.href = "admin.html";
  });

  // Validate an existing token before displaying the admin area.
  if (CampusAPI.getToken()) {
    CampusAPI.request({ url: "/api/auth/me" }).done(function (data) {
      if (data.user.role === "admin") showApp();
      else { CampusAPI.clearSession(); $login.removeClass("d-none"); }
    }).fail(function () { CampusAPI.clearSession(); $login.removeClass("d-none"); });
  }
});
