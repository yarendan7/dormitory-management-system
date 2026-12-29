
<?php
header("Content-Type: application/json; charset=UTF-8");
require_once "../config.php";

$method = $_SERVER["REQUEST_METHOD"];

try {

    if ($method === "GET") {
        $stmt = $pdo->query("
            SELECT * FROM maintenance_requests
            ORDER BY id DESC
        ");
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));

    } elseif ($method === "POST") {

        $data = json_decode(file_get_contents("php://input"), true);

        if (
            empty($data["student_id"]) ||
            empty($data["category"]) ||
            empty($data["description"])
        ) {
            http_response_code(400);
            echo json_encode(["error" => "Please fill in all required fields."]);
            exit;
        }

        $stmt = $pdo->prepare("
            INSERT INTO maintenance_requests
            (student_id, room_number, category, description, status, request_date)
            VALUES (?, ?, ?, ?, 'Pending', CURDATE())
        ");

        $stmt->execute([
            $data["student_id"],
            $data["room_number"] ?? "",
            $data["category"],
            $data["description"]
        ]);

        echo json_encode(["message" => "Maintenance request added successfully."]);

    } elseif ($method === "PUT") {

        $data = json_decode(file_get_contents("php://input"), true);
        $allowed = ["Pending", "In Progress", "Completed"];

        if (empty($data["id"]) || !in_array($data["status"] ?? "", $allowed, true)) {
            http_response_code(400);
            echo json_encode(["error" => "Invalid request data"]);
            exit;
        }

        $stmt = $pdo->prepare("
            UPDATE maintenance_requests
            SET status = ?
            WHERE id = ?
        ");
        $stmt->execute([$data["status"], $data["id"]]);

        echo json_encode(["message" => "Request status updated"]);

    } else {
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed"]);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "Database operation failed"]);
}
?>
