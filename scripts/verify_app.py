import json
import os

def verify_all():
    print("--- Verifying moTway8 Application Requirements ---")
    
    # 1. Verify quotes.json
    with open("src/quotes.json", "r", encoding="utf-8") as f:
        data = json.load(f)
        
    assert len(data) == 10, f"Expected 10 moods, got {len(data)}"
    total_quotes = 0
    print("Verified 10 Top Worldwide Moods:")
    for mood_id, info in data.items():
        mood = info["mood"]
        quotes = info["quotes"]
        count = info["count"]
        assert len(quotes) >= 200, f"Mood {mood_id} has {len(quotes)} quotes (< 200)!"
        assert count == len(quotes), f"Count mismatch in {mood_id}"
        for q in quotes:
            assert q["quote"].strip(), f"Empty quote in {mood_id}"
            assert q["author"].strip(), f"Empty author in {mood_id}"
        total_quotes += len(quotes)
        print(f"  • [{mood['emoji']}] {mood['name']} ({mood_id}): {len(quotes)} quotes (>= 200)")
        
    print(f"\nTotal Hardcoded Quotes: {total_quotes} (>= 2,000)")
    assert total_quotes >= 2000, "Total quotes less than 2000!"
    
    # 2. Verify Icon Generation
    icon_paths = [
        "src/assets/icon.png",
        "src-tauri/icons/icon.png",
        "src-tauri/icons/32x32.png",
        "src-tauri/icons/128x128.png",
        "src-tauri/icons/128x128@2x.png",
        "src-tauri/gen/android/app/src/main/res/mipmap-mdpi/ic_launcher.png",
        "src-tauri/gen/android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png",
        "src-tauri/gen/android/app/src/main/res/mipmap-hdpi/ic_launcher.png",
        "src-tauri/gen/android/app/src/main/res/mipmap-xhdpi/ic_launcher.png",
        "src-tauri/gen/android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png",
        "src-tauri/gen/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png",
    ]
    for p in icon_paths:
        assert os.path.exists(p), f"Missing icon at {p}"
    print("\nAll Calm #369369 Icons Verified for Android, Tauri, and Web!")
    
    # 3. Verify Light Theme Only
    with open("src/styles.css", "r", encoding="utf-8") as f:
        css = f.read()
    assert "#369369" in css, "Primary color #369369 missing in styles.css"
    assert "color-scheme: light" in css, "Light theme directive missing in styles.css"
    assert "prefers-color-scheme: dark" in css, "Dark mode override missing in styles.css"
    print("Light Theme Only & #369369 Color Scheme Verified!")

    # 4. Verify No Mood Stored
    with open("src/main.js", "r", encoding="utf-8") as f:
        js = f.read()
    assert "localStorage" not in js, "LocalStorage detected! Requirement says do not store mood selection."
    assert "sessionStorage" not in js, "SessionStorage detected! Requirement says do not store mood selection."
    print("Stateless Mood Selection (No storage) Verified!")

    # 5. Verify Multi-Slot Daily Mood Reminders
    with open("src/index.html", "r", encoding="utf-8") as f:
        html = f.read()
    assert 'id="reminder-dialog"' in html, "Missing reminder-dialog in index.html"
    assert 'closedby="any"' in html, "Missing closedby='any' on reminder-dialog"

    with open("src-tauri/src/reminders.rs", "r", encoding="utf-8") as f:
        reminders_rs = f.read()
    for slot_id in ["morning", "afternoon", "evening", "night"]:
        assert f'"{slot_id}"' in reminders_rs, f"Missing {slot_id} preset in reminders.rs"

    manifest_path = "src-tauri/gen/android/app/src/main/AndroidManifest.xml"
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = f.read()
    assert "POST_NOTIFICATIONS" in manifest, "Missing POST_NOTIFICATIONS permission in AndroidManifest.xml"
    assert "RECEIVE_BOOT_COMPLETED" in manifest, "Missing RECEIVE_BOOT_COMPLETED permission in AndroidManifest.xml"
    assert ".ReminderReceiver" in manifest, "Missing ReminderReceiver in AndroidManifest.xml"
    assert os.path.exists("src-tauri/gen/android/app/src/main/java/com/motway/app/ReminderManager.kt"), (
        "Missing ReminderManager.kt"
    )
    print("Multi-Slot Daily Mood Reminders (Morning, Afternoon, Evening, Before Night + Custom) Verified!")
    
    print("\nALL VERIFICATIONS PASSED 100%!")

if __name__ == "__main__":
    verify_all()
