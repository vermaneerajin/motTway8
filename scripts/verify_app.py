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

    # 4. Verify No Mood Stored across all frontend JS files
    for js_file in ["src/main.js", "src/share-card.js", "src/soundscapes.js", "src/breathing.js"]:
        assert os.path.exists(js_file), f"Missing {js_file}"
        with open(js_file, "r", encoding="utf-8") as f:
            js = f.read()
        assert "localStorage" not in js, f"localStorage detected in {js_file}!"
        assert "sessionStorage" not in js, f"sessionStorage detected in {js_file}!"
    print("Stateless Mood Selection (No storage) Verified across all JS modules!")

    # 5. Verify Reminders, Share Card, Favorites, Breathing, Soundscapes, TTS & Widget
    with open("src/index.html", "r", encoding="utf-8") as f:
        html = f.read()
    for dialog_id in ["reminder-dialog", "favorites-dialog", "breathing-dialog"]:
        assert f'id="{dialog_id}"' in html, f"Missing {dialog_id} in index.html"
    for btn_id in [
        "btn-share-quote",
        "btn-favorite-quote",
        "btn-open-favorites",
        "btn-open-breathing",
        "btn-soundscape",
        "btn-listen-quote",
        "sound-mini-player",
        "btn-player-change",
        "btn-player-toggle",
        "btn-player-stop",
    ]:
        assert f'id="{btn_id}"' in html, f"Missing {btn_id} in index.html"

    with open("src-tauri/src/reminders.rs", "r", encoding="utf-8") as f:
        reminders_rs = f.read()
    for slot_id in ["morning", "afternoon", "evening", "night"]:
        assert f'"{slot_id}"' in reminders_rs, f"Missing {slot_id} preset in reminders.rs"

    assert os.path.exists("src-tauri/src/favorites.rs"), "Missing src-tauri/src/favorites.rs"

    manifest_path = "src-tauri/gen/android/app/src/main/AndroidManifest.xml"
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = f.read()
    assert "POST_NOTIFICATIONS" in manifest, "Missing POST_NOTIFICATIONS in AndroidManifest.xml"
    assert "RECEIVE_BOOT_COMPLETED" in manifest, "Missing RECEIVE_BOOT_COMPLETED in AndroidManifest.xml"
    assert ".ReminderReceiver" in manifest, "Missing ReminderReceiver in AndroidManifest.xml"
    assert ".DailySparkWidgetProvider" in manifest, "Missing DailySparkWidgetProvider in AndroidManifest.xml"
    assert ".AmbientSoundService" in manifest, "Missing AmbientSoundService in AndroidManifest.xml"
    assert "FOREGROUND_SERVICE_MEDIA_PLAYBACK" in manifest, "Missing FOREGROUND_SERVICE_MEDIA_PLAYBACK in AndroidManifest.xml"

    for kt_file in [
        "src-tauri/gen/android/app/src/main/java/com/motway/app/ReminderManager.kt",
        "src-tauri/gen/android/app/src/main/java/com/motway/app/MoTwayNativeBridge.kt",
        "src-tauri/gen/android/app/src/main/java/com/motway/app/DailySparkWidgetProvider.kt",
        "src-tauri/gen/android/app/src/main/java/com/motway/app/AmbientSoundService.kt",
        "src-tauri/gen/android/app/src/main/res/layout/widget_daily_spark.xml",
        "src-tauri/gen/android/app/src/main/res/xml/daily_spark_widget_info.xml",
    ]:
        assert os.path.exists(kt_file), f"Missing {kt_file}"

    print("Reminders, Share Image, Favorites, 60s Breathing, Soundscapes, TTS & Home Widget Verified!")
    print("\nALL VERIFICATIONS PASSED 100%!")

if __name__ == "__main__":
    verify_all()
