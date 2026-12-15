<?php
// Étape 7 : POST save-team.php (le formulaire « Enregistrer l'équipe ») enregistre l'équipe, puis redirige.
// Niveaux : ★ facile, ★★ moyen. Fais les TODO dans l'ordre de leurs numéros (les TODO 3 et 4 sont dans my-teams.php).

require __DIR__ . '/src/db.php';
require __DIR__ . '/src/team.php';

session_start();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: index.html');
    exit;
}

$team = getTeam();

// 1. Le nom de l'équipe, sans les espaces autour
$name = trim($_POST['name'] ?? '');

// 2. On ne fait jamais confiance au formulaire : nom vide, trop long (VARCHAR(40)) ou équipe vide → refus
//    mb_strlen compte les caractères (« É » = 1), strlen compterait les octets
if ($name === '' || mb_strlen($name) > 40 || count($team) === 0) {
    header('Location: my-teams.php?error=1');
    exit; // sans exit, PHP continuerait et enregistrerait quand même
}

// 3. L'équipe : le nom vient du visiteur, donc requête préparée
$db = getDb();

$statement = $db->prepare('INSERT INTO team (name) VALUES (:name)');
$statement->execute(['name' => $name]);
// L'id que MySQL vient de donner à l'équipe
$teamId = (int) $db->lastInsertId();

// 4. Ses membres : la requête est préparée une fois, puis exécutée pour chaque Pokémon
$statement = $db->prepare('INSERT INTO team_member (team_id, pokemon_id, position) VALUES (:team_id, :pokemon_id, :position)');
foreach ($team as $index => $pokemonId) {
    $statement->execute([
        'team_id' => $teamId,
        'pokemon_id' => $pokemonId,
        'position' => $index + 1, // les index commencent à 0, les positions à 1
    ]);
}

// 5. Post/Redirect/Get : un F5 sur la page suivante ne renverra pas le formulaire
header('Location: my-teams.php?saved=' . $teamId);
exit;
