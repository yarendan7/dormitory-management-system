
<?php
header("Content-Type: application/json; charset=UTF-8");

require_once "../config.php";

$method = $_SERVER["REQUEST_METHOD"];

// Returns an error message if the student cannot be placed in the room,
// or null if the assignment is allowed. Call it inside a transaction:
// FOR UPDATE locks the room so two requests cannot take the last place.
function getRoomError($pdo, $roomNumber, $studentId) {

    if ($roomNumber === "") {
        return null; // "Not assigned" is allowed
    }

    $stmt = $pdo->prepare(
        "SELECT capacity FROM rooms WHERE room_number = ? FOR UPDATE"
    );
    $stmt->execute([$roomNumber]);
    $room = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$room) {
        return "Room $roomNumber does not exist.";
    }

    // The student being edited is not counted twice
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM students
        WHERE room_number = ? AND student_id <> ?"
    );
    $stmt->execute([$roomNumber, $studentId]);

    if ((int) $stmt->fetchColumn() >= (int) $room["capacity"]) {
        return "Room $roomNumber is full. Please choose another room.";
    }

    return null;
}

function rejectAssignment($pdo, $message) {
    $pdo->rollBack();
    http_response_code(409);
    echo json_encode(["error" => $message]);
    exit;
}

try {

    if ($method === "GET") {

        $stmt = $pdo->query(
            "SELECT * FROM students ORDER BY id DESC"
        );

        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));

    } elseif ($method === "POST") {

        $data = json_decode(file_get_contents("php://input"), true);

        if (
            empty($data["student_id"]) ||
            empty($data["full_name"]) ||
            empty($data["email"])
        ) {
            http_response_code(400);
            echo json_encode(["error" => "Required fields are missing"]);
            exit;
        }

        $roomNumber = trim($data["room_number"] ?? "");

        $pdo->beginTransaction();

        $roomError = getRoomError($pdo, $roomNumber, $data["student_id"]);
        if ($roomError) {
            rejectAssignment($pdo, $roomError);
        }

        $stmt = $pdo->prepare(
            "INSERT INTO students
            (student_id, full_name, email, phone, department, room_number)
            VALUES (?, ?, ?, ?, ?, ?)"
        );

        $stmt->execute([
            $data["student_id"],
            $data["full_name"],
            $data["email"],
            $data["phone"] ?? "",
            $data["department"] ?? "",
            $roomNumber
        ]);

        $pdo->commit();

        echo json_encode(["message" => "Student added successfully"]);

    } elseif ($method === "PUT") {

        $data = json_decode(file_get_contents("php://input"), true);

        $roomNumber = trim($data["room_number"] ?? "");

        $pdo->beginTransaction();

        $stmt = $pdo->prepare(
            "SELECT room_number FROM students WHERE student_id = ?"
        );
        $stmt->execute([$data["student_id"]]);
        $currentRoom = (string) $stmt->fetchColumn();

        // Only check the room when it changes, so other details stay editable
        if ($roomNumber !== $currentRoom) {
            $roomError = getRoomError($pdo, $roomNumber, $data["student_id"]);
            if ($roomError) {
                rejectAssignment($pdo, $roomError);
            }
        }

        $stmt = $pdo->prepare(
            "UPDATE students SET
            full_name = ?,
            email = ?,
            phone = ?,
            department = ?,
            room_number = ?
            WHERE student_id = ?"
        );

        $stmt->execute([
            $data["full_name"],
            $data["email"],
            $data["phone"] ?? "",
            $data["department"] ?? "",
            $roomNumber,
            $data["student_id"]
        ]);

        $pdo->commit();

        echo json_encode(["message" => "Student updated successfully"]);

    } elseif ($method === "DELETE") {

        $data = json_decode(file_get_contents("php://input"), true);

        $stmt = $pdo->prepare(
            "DELETE FROM students WHERE student_id = ?"
        );

        $stmt->execute([$data["student_id"]]);

        echo json_encode(["message" => "Student deleted successfully"]);

    } else {
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed"]);
    }

} catch (PDOException $e) {

    http_response_code(500);
    echo json_encode(["error" => "Database operation failed"]);
}
?>
