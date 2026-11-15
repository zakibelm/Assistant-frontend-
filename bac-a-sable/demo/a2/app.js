// Logique métier de la démo : ne pas modifier lors d'une refonte.

function startTrial() {
  alert("Essai gratuit lancé !");
}

function choosePlan(plan) {
  console.log("Formule choisie :", plan);
  localStorage.setItem("plan", plan);
}

function sendForm(event) {
  event.preventDefault();
  var form = document.getElementById("contact-form");
  var data = new FormData(form);
  var status = document.getElementById("form-status");

  if (!data.get("email") || !data.get("message")) {
    status.textContent = "Merci de remplir l'email et le message.";
    return false;
  }

  status.textContent = "Message envoyé, merci " + (data.get("nom") || "") + " !";
  form.reset();
  return false;
}
