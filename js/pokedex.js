// Étape 2 : la liste, la recherche, le tri et la fiche détaillée.
// Niveaux : ★ facile, ★★ moyen, ★★★ difficile. Les fonctions à écrire sont rangées dans cet ordre.
// Chaque fonction a sa spécification juste au-dessus d'elle : ce qu'elle reçoit, ce qu'elle renvoie
// ou ce qu'elle fait (avec le HTML à fabriquer) et ses règles. La page de l'étape 2 dit pourquoi elle
// existe, comment la découper et comment vérifier qu'elle marche. Le CSS est déjà écrit : avec les
// bonnes balises et les bonnes classes, tes éléments sont stylés tout seuls.

/**
 * Les 151 Pokémon propres de l'étape 1.
 * Ici, le tableau est vide : c'est main.js qui le remplit au démarrage, avec
 *   allPokemons = await loadPokedex();
 * Les fichiers JavaScript d'une même page partagent leurs variables globales : main.js peut donc
 * remplir cette variable, et tes fonctions la lisent une fois la page chargée.
 * Vérifie-le : dans la console de index.html, tape allPokemons.length (151).
 */
let allPokemons = [];

/**
 * Les critères choisis par l'utilisateur : ce qu'il cherche, et comment il trie.
 * setupList les met à jour, getVisiblePokemons s'en sert pour calculer la liste à afficher.
 */
const criteria = {
  query: '', // le texte tapé dans la recherche, "" au départ
  sort: 'number', // 'number' (par numéro) ou 'name' (par nom)
};

/** Le Pokémon affiché dans la fiche détaillée (null tant qu'aucune fiche n'est ouverte). */
let currentPokemon = null;

// Les éléments de la page dont tu as besoin, déjà récupérés une fois pour toutes : utilise-les.
const listElement = document.querySelector('#pokemon-list'); // la liste des cartes (<ul>)
const listStatus = document.querySelector('#list-status'); // le message sous la liste
const searchInput = document.querySelector('#search'); // le champ de recherche
const sortButton = document.querySelector('#sort'); // le bouton de tri (# ou A)

/**
 * ★ createCard : la carte d'un Pokémon, prête à être ajoutée à la liste.
 *
 * Reçoit : un Pokémon propre (le format de l'étape 1).
 *   { id: 7, number: "007", name: "Carapuce", image: "https://…/7.png", … }
 * Renvoie : un <li> qui contient sa carte.
 *   <li>
 *     <button type="button" class="card" data-id="7">
 *       <span class="card-number">#007</span>
 *       <img class="card-image" src="https://…/7.png" alt="" width="72" height="72">
 *       <span class="card-name">Carapuce</span>
 *     </button>
 *   </li>
 * Règles :
 *   - elle fabrique l'élément et le renvoie, elle ne l'ajoute pas à la page (c'est le travail de renderList) ;
 *   - les textes se remplissent avec textContent, jamais avec innerHTML ;
 *   - l'image est décorative (le nom est écrit juste en dessous) : son alt reste vide ;
 *   - data-id contient l'identifiant du Pokémon : il dira plus tard sur quelle carte on a cliqué.
 *
 * @param {Pokemon} pokemon
 * @returns {HTMLLIElement}
 */
function createCard(pokemon) {
  // 1. Le numéro, avec son #
  const number = document.createElement('span');
  number.className = 'card-number';
  number.textContent = `#${pokemon.number}`;

  // 2. L'image, décorative : alt vide
  const image = document.createElement('img');
  image.className = 'card-image';
  image.src = pokemon.image;
  image.alt = '';
  image.width = 72;
  image.height = 72;

  // 3. Le nom
  const name = document.createElement('span');
  name.className = 'card-name';
  name.textContent = pokemon.name;

  // 4. Le bouton qui regroupe tout, avec l'id du Pokémon dans data-id
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'card';
  button.dataset.id = pokemon.id;
  // La carte naît déjà marquée si son Pokémon est dans l'équipe (sinon une recherche efface la marque)
  button.classList.toggle('card-in-team', isInTeam(pokemon.id));
  button.append(number, image, name);

  // 5. Le <li> qui contient le bouton
  const item = document.createElement('li');
  item.append(button);
  return item;
}

/**
 * ★ renderList : affiche la liste de Pokémon qu'on lui donne, une carte par Pokémon.
 *
 * Reçoit : une liste de Pokémon propres (les 151, ou le résultat d'une recherche).
 *   [{ id: 1, name: "Bulbizarre", … }, { id: 2, name: "Herbizarre", … }]
 * Fait :
 *   - vide listElement (la liste #pokemon-list), puis y ajoute une carte par Pokémon (createCard) ;
 *   - si la liste reçue est vide, écrit « Aucun Pokémon ne correspond à votre recherche. » dans listStatus ;
 *   - sinon, vide ce message.
 * Règles :
 *   - elle ne sait pas d'où viennent les Pokémon, ni pourquoi la liste a changé : elle affiche ce qu'on lui donne ;
 *   - les anciennes cartes disparaissent : après une recherche, il ne reste que les nouvelles.
 *
 * @param {Pokemon[]} pokemons
 */
function renderList(pokemons) {
  // 1. On vide la liste : les anciennes cartes disparaissent
  listElement.replaceChildren();

  // 2. Une carte par Pokémon
  pokemons.forEach((pokemon) => {
    listElement.append(createCard(pokemon));
  });

  // 3. Le message : seulement si aucun Pokémon ne correspond
  listStatus.textContent = pokemons.length === 0
    ? 'Aucun Pokémon ne correspond à votre recherche.'
    : '';
}

/**
 * Fourni : met un texte en minuscules et sans accents, pour comparer ce que l'utilisateur tape
 * avec nos données. "Évoli", "EVOLI" et "evoli" deviennent tous "evoli".
 * @param {string} text
 * @returns {string}
 */
function normalize(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/**
 * ★★ getVisiblePokemons : les Pokémon à afficher, d'après les critères de l'utilisateur.
 *
 * Reçoit : rien. Elle lit allPokemons et criteria, en haut de ce fichier.
 *   criteria = { query: "evoli", sort: "number" }
 * Renvoie : les Pokémon dont le nom contient criteria.query, triés selon criteria.sort.
 *   [{ id: 133, name: "Évoli", … }]
 * Règles :
 *   - la recherche ignore les majuscules et les accents : "evoli" trouve "Évoli" (normalize est fournie) ;
 *   - une recherche vide garde les 151 Pokémon ;
 *   - criteria.sort vaut "number" (tri par id) ou "name" (tri par nom, à la française) ;
 *   - allPokemons ne doit jamais changer d'ordre : trie une copie ;
 *   - elle ne touche pas au DOM (c'est ce qui la rend facile à tester dans tests.html).
 *
 * @returns {Pokemon[]}
 */
function getVisiblePokemons() {
  // 1. Ce que l'utilisateur cherche, sans majuscules ni accents
  const query = normalize(criteria.query.trim());
  // Bonus : "#007" ou "007" cherche aussi par numéro
  const numberQuery = query.replace('#', '');

  // 2. On garde les Pokémon dont le nom (ou le numéro) contient la recherche.
  //    filter renvoie un nouveau tableau : allPokemons n'est pas touché.
  const visible = allPokemons.filter((pokemon) =>
    normalize(pokemon.name).includes(query) || pokemon.number.includes(numberQuery)
  );

  // 3. On trie cette copie selon le critère choisi
  if (criteria.sort === 'name') {
    visible.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  } else {
    visible.sort((a, b) => a.id - b.id);
  }

  return visible;
}

/** Fourni : affiche la liste selon les critères actuels. */
function refreshList() {
  renderList(getVisiblePokemons());
}

/**
 * ★★ setupList : branche les événements de la liste. main.js l'appelle une fois, au démarrage.
 *
 * Reçoit : rien.
 * Fait, en trois écouteurs :
 *   1. La recherche : chaque lettre tapée dans searchInput (événement input) met à jour criteria.query,
 *      puis appelle refreshList().
 *   2. Le tri : un clic sur sortButton bascule criteria.sort entre "number" et "name", le texte du bouton
 *      entre "#" et "A", et son aria-label entre "Trier par nom" et "Trier par numéro", puis appelle refreshList().
 *   3. Le clic sur une carte : ouvre sa fiche avec showDetail(id).
 * Règles :
 *   - un seul écouteur de clic pour les 151 cartes, posé sur listElement (délégation d'événements) ;
 *   - un clic entre deux cartes ne fait rien ;
 *   - l'aria-label annonce ce que fera le prochain clic (un lecteur d'écran le lit).
 * ★★★ Les flèches de la fiche (#detail-prev, #detail-next) s'écrivent ici aussi, une fois showDetail écrite :
 *   - elles affichent le Pokémon du numéro précédent ou suivant (le 006 et le 008 depuis le 007),
 *     quel que soit le tri ou la recherche ;
 *   - elles ont besoin de showDetail et de currentPokemon.
 */
function setupList() {
  // 1. La recherche : à chaque lettre tapée, on met à jour le critère et on réaffiche
  searchInput.addEventListener('input', () => {
    criteria.query = searchInput.value;
    refreshList();
  });

  // 2. Le tri : on bascule entre "number" et "name"
  sortButton.addEventListener('click', () => {
    if (criteria.sort === 'number') {
      criteria.sort = 'name';
      sortButton.textContent = 'A';
      sortButton.setAttribute('aria-label', 'Trier par numéro'); // ce que fera le prochain clic
    } else {
      criteria.sort = 'number';
      sortButton.textContent = '#';
      sortButton.setAttribute('aria-label', 'Trier par nom');
    }
    refreshList();
  });

  // 3. Le clic sur une carte : un seul écouteur sur la liste (délégation d'événements)
  listElement.addEventListener('click', (event) => {
    // On remonte du clic jusqu'à la carte (on a pu cliquer sur l'image ou le nom)
    const card = event.target.closest('.card');
    if (!card) {
      return; // clic entre deux cartes
    }
    showDetail(Number(card.dataset.id));
  });

  // 4. ★★★ Les flèches de la fiche : le numéro d'avant ou d'après, quel que soit le tri ou la recherche
  document.querySelector('#detail-prev').addEventListener('click', () => {
    showDetail(currentPokemon.id - 1);
  });
  document.querySelector('#detail-next').addEventListener('click', () => {
    showDetail(currentPokemon.id + 1);
  });
}

/**
 * Fourni : la pastille d'un type, pour la fiche.
 *   { key: "water", label: "Eau" } donne <li class="type-pill" data-type="water">Eau</li>
 * @param {{key: string, label: string}} type
 * @returns {HTMLLIElement}
 */
function createTypePill(type) {
  const pill = document.createElement('li');
  pill.className = 'type-pill';
  pill.dataset.type = type.key;
  pill.textContent = type.label;
  return pill;
}

/**
 * Fourni : la ligne d'une statistique, pour la fiche. La barre fait value / 255 de la largeur.
 *   { label: "PV", value: 44 } donne
 *   <li class="stat">
 *     <span class="stat-label">PV</span>
 *     <span class="stat-value">044</span>
 *     <span class="stat-bar"><span class="stat-fill" style="width: 17%"></span></span>
 *   </li>
 * @param {{label: string, value: number}} stat
 * @returns {HTMLLIElement}
 */
function createStatRow(stat) {
  const label = document.createElement('span');
  label.className = 'stat-label';
  label.textContent = stat.label;

  const value = document.createElement('span');
  value.className = 'stat-value';
  value.textContent = String(stat.value).padStart(3, '0');

  const fill = document.createElement('span');
  fill.className = 'stat-fill';
  fill.style.width = `${Math.round((stat.value / 255) * 100)}%`;
  const bar = document.createElement('span');
  bar.className = 'stat-bar';
  bar.append(fill);

  const row = document.createElement('li');
  row.className = 'stat';
  row.append(label, value, bar);
  return row;
}

/**
 * ★★★ showDetail : remplit la fiche d'un Pokémon.
 *
 * Reçoit : l'identifiant d'un Pokémon, un nombre.
 *   7
 * Déjà fourni dans la fonction : retrouver le Pokémon, le garder dans currentPokemon, et afficher la fiche.
 * Un clic sur une carte ouvre donc déjà la fiche, avec ses textes d'attente (« À remplir »).
 * Fait (à toi, au milieu de la fonction) : remplace les textes d'attente par les données du Pokémon.
 *   Les id sont déjà dans index.html :
 *   - #detail-name, #detail-number : le nom, et le numéro avec son # ("#007") ;
 *   - #detail-image : l'image, avec le nom du Pokémon en alt ;
 *   - #detail-weight, #detail-height, #detail-description : le poids, la taille et la description ;
 *   - #detail-abilities : les capacités, une par ligne, reliées par "\n" (le CSS respecte les retours à la ligne) ;
 *   - #view-detail : le type principal (types[0].key) dans l'attribut data-type, qui colore la fiche ;
 *   - #detail-types : une pastille par type, fabriquée par createTypePill(type) (fournie) ;
 *   - #detail-stats : une ligne par statistique, fabriquée par createStatRow(stat) (fournie) ;
 *   - #detail-prev, #detail-next : désactivés (disabled) sur le premier et sur le dernier Pokémon.
 * Règles :
 *   - chaque clic remplace le contenu de la fiche : vide les listes des types et des statistiques avant
 *     de les remplir, sinon les pastilles du Pokémon d'avant restent.
 *
 * @param {number} id
 */
function showDetail(id) {
  // Fourni : retrouver le Pokémon cliqué, et le garder pour les flèches.
  const pokemon = allPokemons.find((item) => item.id === id);
  if (!pokemon) {
    return;
  }
  currentPokemon = pokemon;

  // 1. Les textes simples
  document.querySelector('#detail-name').textContent = pokemon.name;
  document.querySelector('#detail-number').textContent = `#${pokemon.number}`;
  document.querySelector('#detail-weight').textContent = pokemon.weight;
  document.querySelector('#detail-height').textContent = pokemon.height;
  document.querySelector('#detail-description').textContent = pokemon.description;
  // Les capacités : une par ligne
  document.querySelector('#detail-abilities').textContent = pokemon.abilities.join('\n');

  // 2. L'image, avec le nom en alt (ici elle n'est pas décorative)
  const image = document.querySelector('#detail-image');
  image.src = pokemon.image;
  image.alt = pokemon.name;

  // 3. Le type principal colore la fiche
  document.querySelector('#view-detail').dataset.type = pokemon.types[0].key;

  // 4. Les types et les stats : on vide d'abord, puis on remplit
  const typesElement = document.querySelector('#detail-types');
  typesElement.replaceChildren();
  pokemon.types.forEach((type) => typesElement.append(createTypePill(type)));

  const statsElement = document.querySelector('#detail-stats');
  statsElement.replaceChildren();
  pokemon.stats.forEach((stat) => statsElement.append(createStatRow(stat)));

  // 5. Les flèches : pas de précédent sur le n° 1, pas de suivant sur le dernier
  document.querySelector('#detail-prev').disabled = pokemon.id === 1;
  document.querySelector('#detail-next').disabled = pokemon.id === allPokemons.length;

  // Fourni : le bouton de l'équipe (étape 3), puis l'affichage de la fiche.
  updateTeamButton(pokemon);
  showView('detail');
}
