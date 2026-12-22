/* Page merci : sortie vers WhatsApp (Thibault) avec message pré-rempli */
(function () {
  'use strict';
  var NUMERO = '33683452801';
  var btn = document.getElementById('wa-btn');
  if (!btn) return;

  var data = null;
  try { data = JSON.parse(sessionStorage.getItem('mip_wa') || 'null'); } catch (e) { data = null; }

  var lignes = ['Bonjour, je viens de demander mon diagnostic gratuit sur mesimpayes.eu.'];
  if (data) {
    if (data.nom) lignes.push('Nom : ' + data.nom);
    if (data.entreprise) lignes.push('Entreprise : ' + data.entreprise);
    if (data.montant) lignes.push('Montant impayé : ' + data.montant);
    if (data.retard) lignes.push('Retard : ' + data.retard);
  }
  lignes.push('Je peux vous envoyer ma facture ici.');
  var url = 'https://wa.me/' + NUMERO + '?text=' + encodeURIComponent(lignes.join('\n'));
  btn.href = url;

  // Ouverture automatique seulement juste après l'envoi du formulaire
  if (!data) return;
  try { sessionStorage.removeItem('mip_wa'); } catch (e) { /* rien */ }
  var box = document.getElementById('wa-auto');
  var count = document.getElementById('wa-count');
  var stop = document.getElementById('wa-stop');
  var n = 4;
  box.hidden = false;
  var t = setInterval(function () {
    n -= 1;
    count.textContent = String(n);
    if (n <= 0) {
      clearInterval(t);
      box.hidden = true;
      window.location.href = url;
    }
  }, 1000);
  stop.addEventListener('click', function () { clearInterval(t); box.hidden = true; });
  btn.addEventListener('click', function () { clearInterval(t); box.hidden = true; });
})();
