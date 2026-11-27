# Guide de mise en ligne — site du mariage et QR code

Trois étapes, environ 30 minutes au total. Les étapes 1 et 2 se font avec **vos** comptes : Claude ne peut pas s'y connecter à votre place.

---

## Étape 0 — Compléter le contenu

Ouvrez `docs/config.js` et remplacez tout ce qui est entre crochets `[…]` :
- prénoms
- programme
- lieux
- hébergements
- liste de mariage
- contacts

Une liste vide `[]` masque la section.

> ⚠️ Certains invités ne sont conviés qu'à la cérémonie. Dans le programme, formulez la partie dîner avec précaution, par exemple « Pour les invités conviés au dîner », ou retirez-la du site.

---

## Étape 1 — Le tableau des réponses (Google Sheets)

1. Ouvrez la feuille :
   - Allez sur <https://sheets.google.com> et créez une feuille vide.
   - Nommez-la **Réponses mariage**.
2. Collez le code :
   - Menu **Extensions → Apps Script**.
   - Effacez le contenu de l'éditeur.
   - Collez **tout** le fichier `apps-script/Code.gs`.
3. *(Facultatif)* Pour recevoir un e-mail à chaque réponse, mettez votre adresse entre les guillemets de `EMAIL_ALERTE` en haut du code.
4. Enregistrez (💾).
5. Créez les onglets :
   - En haut de l'éditeur, choisissez la fonction **installer**, puis cliquez **▶ Exécuter**.
   - Google demande une autorisation : **Examiner les autorisations**, choisissez votre compte, puis **Paramètres avancés → Accéder à … (non sécurisé)**, puis **Autoriser**.
   - Ce message est normal pour un script personnel.
   - Les onglets **Réponses** et **Synthèse** apparaissent dans la feuille.
6. Publiez le script :
   - Cliquez **Déployer → Nouveau déploiement**.
   - Roue dentée ⚙️ → **Application Web**.
   - *Exécuter en tant que* : **Moi**.
   - *Qui a accès* : **Tout le monde**.
   - Cliquez **Déployer**.
7. Copiez l'**URL de l'application Web**. Elle se termine par `/exec`.
8. Collez cette URL dans `docs/config.js`, à la ligne `urlAppsScript: "",`, entre les guillemets.

**Vérifier :** collez l'URL dans un navigateur. La réponse doit contenir `"ok":true`.

> Si vous modifiez `Code.gs` plus tard, il faut republier le script :
> - **Déployer → Gérer les déploiements → ✏️ → Version : Nouvelle version → Déployer**.
> - L'adresse ne change pas.

---

## Étape 2 — Mettre le site en ligne (GitHub Pages)

1. Créez un compte gratuit sur <https://github.com/signup>.
   - Le nom d'utilisateur choisi apparaîtra dans l'adresse du site : `https://<nom>.github.io/mariage/`.
2. Dites à Claude que le compte est prêt.
   - Claude installe l'outil GitHub (`winget install GitHub.cli`).
   - Vous lancez vous-même la connexion avec `gh auth login`, en choisissant « GitHub.com », « HTTPS », puis « Login with a web browser ».
3. Claude crée ensuite le dépôt public `mariage`, publie le site depuis le dossier `/docs` et vérifie qu'il est en ligne.

> Le dépôt est public, car c'est la condition pour que GitHub Pages soit gratuit.
> - Il ne contient **aucune réponse d'invité** : elles restent dans votre Google Sheet privée.
> - Le site porte une balise `noindex` pour ne pas apparaître dans les moteurs de recherche.

---

## Étape 3 — Le QR code

**Une fois le site en ligne**, Claude lance :

```
npm run qr -- https://<nom>.github.io/mariage/
```

Cela produit deux fichiers dans le dossier `qr/` :
- `qr-reponse.svg` : vectoriel, idéal pour l'imprimeur.
- `qr-reponse.png` : 1500 px.

Le script relit automatiquement le QR code produit pour vérifier qu'il mène à la bonne adresse.

**Sur le carton réponse (monfairepart.com) :**
- Taille : **2,5 × 2,5 cm minimum**, noir sur blanc, sans rien autour.
- Ajoutez une phrase sous le code, par exemple : *« Répondez avant le 1er mars 2027 »*.
- Ajoutez aussi l'adresse en petit, pour ceux qui ne peuvent pas scanner.
- Si l'éditeur du site ne permet pas d'importer une image, imprimez le QR sur une petite étiquette ou un carton glissé dans la pochette.

---

## Avant d'envoyer les faire-part

- [ ] Imprimez une épreuve et scannez-la avec un iPhone **et** un Android.
- [ ] Envoyez une réponse « Oui » et une réponse « Non » depuis votre téléphone, puis vérifiez qu'elles apparaissent dans l'onglet **Réponses** (et l'e-mail d'alerte si activé).
- [ ] **Supprimez ces lignes de test** dans l'onglet **Réponses**.
- [ ] Vérifiez l'onglet **Synthèse**.

## Pendant la période de réponse

- Si un foyer répond deux fois, il apparaît dans **Synthèse → Doublons possibles**. Gardez la réponse la plus récente et supprimez l'autre ligne.
- Après le **1er mars 2027 à minuit**, le formulaire se ferme tout seul et invite à vous contacter directement.
- Pour voir ce que voient les invités après cette date, ajoutez `?apercu=clos` à la fin de l'adresse du site.

## Aperçu local (facultatif)

Lancez `npm run serve`, puis ouvrez <http://localhost:8080>.

Tant que `urlAppsScript` est vide, le formulaire fonctionne en **mode démonstration** : rien n'est enregistré.
