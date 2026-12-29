
<?php
header("Content-Type: application/json; charset=UTF-8");
require_once "../config.php";

try {
    $stmt = $pdo->query("
        SELECT
            r.room_number,
            r.room_type,
            r.capacity,
            COUNT(s.id) AS occupied
        FROM rooms r
        LEFT JOIN students s ON s.room_number = r.room_number
        GROUP BY r.id, r.room_number, r.room_type, r.capacity
        ORDER BY r.room_number
    ");

    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "Could not load rooms"]);
}
?>
