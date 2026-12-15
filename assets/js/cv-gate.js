// CV gate: the "Download CV" button opens a short form. On submit, /api/cv checks the details
// and returns the PDF, which is then saved. A copy of the request goes to Formspree so it lands in the inbox.
(function () {
  var dialog = document.getElementById("cv-dialog");
  if (!dialog || typeof dialog.showModal !== "function") return;

  var form = dialog.querySelector("form");
  var status = dialog.querySelector(".form-status");
  var button = form.querySelector("button[type=submit]");
  var NOTIFY_URL = "https://formspree.io/f/xppdlbzr";
  var openedAt = 0;

  function field(id) { return document.getElementById(id); }

  function open() {
    openedAt = Date.now();
    status.textContent = "";
    dialog.showModal();
    field("cv-name").focus();
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-cv-open]"), function (el) {
    el.addEventListener("click", open);
  });
  dialog.querySelector("[data-cv-close]").addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("click", function (event) { if (event.target === dialog) dialog.close(); });

  // Old /assets/Marija-Riba-CV.pdf links are redirected here.
  if (/[?&]cv=1\b/.test(window.location.search)) open();

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = {
      name: field("cv-name").value,
      email: field("cv-email").value,
      company: field("cv-company").value,
      consent: field("cv-consent").checked,
      website: field("cv-website").value,
      elapsed: Date.now() - openedAt
    };
    status.textContent = "Preparing your download…";
    status.style.color = "#A8A39A";
    button.disabled = true;

    fetch("/api/cv", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    })
      .then(function (response) {
        if (response.ok) return response.blob();
        return response.json().catch(function () { return {}; }).then(function (body) {
          throw new Error(body.error || "Error " + response.status);
        });
      })
      .then(function (blob) {
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = "Marija-Riba-CV.pdf";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 10000);

        // Email notification via Formspree (best effort; the download doesn't depend on it).
        var note = new FormData();
        note.append("name", data.name);
        note.append("email", data.email);
        note.append("company", data.company);
        note.append("message", "Downloaded the CV from mvriba.com/experience.");
        note.append("_subject", "CV download on mvriba.com");
        fetch(NOTIFY_URL, { method: "POST", body: note, headers: { Accept: "application/json" } }).catch(function () {});

        form.reset();
        status.textContent = "Thanks for stopping by! Your download should start now.";
        status.style.color = "#F5A524";
        setTimeout(function () { if (dialog.open) dialog.close(); }, 2500);
      })
      .catch(function (error) {
        status.textContent = error.message || "Sorry, that didn't work. Please try again, or get in touch and I'll send my CV over.";
        status.style.color = "#FF8A7A";
      })
      .finally(function () {
        button.disabled = false;
      });
  });
})();
