import math
import os
from PIL import Image, ImageDraw, ImageFilter

def create_calm_icon(size=1024, is_foreground=False, is_round=False):
    # Base size for supersampling
    scale = 2
    W = size * scale
    H = size * scale
    
    # Primary color #369369 = (54, 147, 105)
    PRIMARY = (54, 147, 105)
    LIGHT_ACCENT = (142, 212, 178)
    WHITE = (255, 255, 255)
    SOFT_MINT = (226, 245, 235)
    
    if is_foreground:
        # Transparent background for adaptive foreground
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    else:
        # Full background
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    
    draw = ImageDraw.Draw(img)
    
    if not is_foreground:
        # Background shape (squircle, round, or full)
        if is_round:
            draw.ellipse([0, 0, W, H], fill=PRIMARY)
        else:
            # Rounded rectangle (squircle style)
            radius = int(W * 0.22)
            draw.rounded_rectangle([0, 0, W, H], radius=radius, fill=PRIMARY)
            
        # Add subtle radial ambient glow in the center
        glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        glow_draw = ImageDraw.Draw(glow)
        for r in range(int(W * 0.45), 0, -int(W * 0.03)):
            alpha = int(25 * (1 - r / (W * 0.45)))
            glow_draw.ellipse(
                [W//2 - r, H//2 - r, W//2 + r, H//2 + r],
                fill=(LIGHT_ACCENT[0], LIGHT_ACCENT[1], LIGHT_ACCENT[2], alpha)
            )
        img = Image.alpha_composite(img, glow)
        draw = ImageDraw.Draw(img)

    # Foreground Calm Motif:
    # A harmonious composition of soft mood bubbles & a mindful blooming lotus/sprout symbol
    # Center coords
    cx, cy = W // 2, H // 2
    
    # 1. Subtle translucent aura circles (mindful bubbles)
    # Background soft bubbles
    bubbles_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    b_draw = ImageDraw.Draw(bubbles_layer)
    
    # Floating ambient bubbles around the center
    bubble_specs = [
        (cx - int(W * 0.18), cy - int(H * 0.16), int(W * 0.14), (255, 255, 255, 35)),
        (cx + int(W * 0.20), cy - int(H * 0.14), int(W * 0.11), (255, 255, 255, 30)),
        (cx - int(W * 0.14), cy + int(H * 0.20), int(W * 0.09), (255, 255, 255, 25)),
        (cx + int(W * 0.16), cy + int(H * 0.18), int(W * 0.13), (255, 255, 255, 32)),
    ]
    for bx, by, br, bcol in bubble_specs:
        b_draw.ellipse([bx - br, by - br, bx + br, by + br], fill=bcol)
        # Highlight rim
        b_draw.arc([bx - br, by - br, bx + br, by + br], 180, 270, fill=(255, 255, 255, 80), width=max(2, int(W * 0.006)))

    img = Image.alpha_composite(img, bubbles_layer)
    
    # 2. Main Center Calming Element:
    # Serene Lotus / Petal Bloom (representing uplifted thoughts & peaceful mind)
    petal_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    p_draw = ImageDraw.Draw(petal_layer)
    
    if is_foreground:
        petal_color = PRIMARY
        center_color = (40, 115, 80)
        bubble_glow = (54, 147, 105, 40)
    else:
        petal_color = WHITE
        center_color = SOFT_MINT
        bubble_glow = (255, 255, 255, 60)
        
    # Main central calming bubble contour
    main_r = int(W * 0.32)
    p_draw.ellipse([cx - main_r, cy - main_r, cx + main_r, cy + main_r], 
                   outline=bubble_glow, width=int(W * 0.012))

    # Center Lotus / Leaf Motif:
    # Central tall petal
    petal_h = int(W * 0.22)
    petal_w = int(W * 0.075)
    
    def draw_petal(angle_deg, length, width, color):
        rad = math.radians(angle_deg)
        cos_a = math.cos(rad)
        sin_a = math.sin(rad)
        
        # Base point
        bx = cx + sin_a * int(W * 0.05)
        by = cy + int(W * 0.06) - cos_a * int(W * 0.05)
        
        # Tip point
        tx = cx + sin_a * (int(W * 0.05) + length)
        ty = cy + int(W * 0.06) - cos_a * (int(W * 0.05) + length)
        
        # Control points for curved leaf
        perp_x = -cos_a * width
        perp_y = -sin_a * width
        
        # Create polygon approximating petal
        points = []
        steps = 16
        # Left side
        for i in range(steps + 1):
            t = i / steps
            # Quadratic bezier
            # P0 = base, P1 = control point, P2 = tip
            ctrl_x = (bx + tx) / 2 + perp_x
            ctrl_y = (by + ty) / 2 + perp_y
            px = (1 - t)**2 * bx + 2 * (1 - t) * t * ctrl_x + t**2 * tx
            py = (1 - t)**2 * by + 2 * (1 - t) * t * ctrl_y + t**2 * ty
            points.append((px, py))
        # Right side
        for i in range(steps + 1):
            t = i / steps
            ctrl_x = (bx + tx) / 2 - perp_x
            ctrl_y = (by + ty) / 2 - perp_y
            px = (1 - t)**2 * tx + 2 * (1 - t) * t * ctrl_x + t**2 * bx
            py = (1 - t)**2 * ty + 2 * (1 - t) * t * ctrl_y + t**2 * by
            points.append((px, py))
            
        p_draw.polygon(points, fill=color)

    # Draw side petals (lotus bloom)
    draw_petal(-38, int(petal_h * 0.72), int(petal_w * 0.75), petal_color)
    draw_petal(38, int(petal_h * 0.72), int(petal_w * 0.75), petal_color)
    draw_petal(-20, int(petal_h * 0.88), int(petal_w * 0.85), petal_color)
    draw_petal(20, int(petal_h * 0.88), int(petal_w * 0.85), petal_color)
    # Center upright petal
    draw_petal(0, petal_h, petal_w, petal_color)
    
    # Calm base water ripple / cradle curve
    cradle_y = cy + int(W * 0.08)
    cradle_w = int(W * 0.16)
    cradle_h = int(W * 0.04)
    p_draw.ellipse([cx - cradle_w, cradle_y - cradle_h, cx + cradle_w, cradle_y + cradle_h], 
                   fill=petal_color)
                   
    # Floating little zen spark / droplet above the central petal
    spark_y = cy - int(W * 0.20)
    spark_r = int(W * 0.024)
    p_draw.ellipse([cx - spark_r, spark_y - spark_r, cx + spark_r, spark_y + spark_r], fill=petal_color)

    img = Image.alpha_composite(img, petal_layer)
    
    # Downsample to target size with LANCZOS for crystal-clear smooth anti-aliased icon
    final_img = img.resize((size, size), Image.Resampling.LANCZOS)
    return final_img

def generate_all_icons():
    print("Generating icons...")
    # Base master icon
    master = create_calm_icon(size=512, is_foreground=False, is_round=False)
    master_round = create_calm_icon(size=512, is_foreground=False, is_round=True)
    master_fg = create_calm_icon(size=512, is_foreground=True)
    
    # Save master icon in project root & src-tauri/icons
    os.makedirs("src-tauri/icons", exist_ok=True)
    os.makedirs("src/assets", exist_ok=True)
    master.save("src/assets/icon.png")
    master.save("src-tauri/icons/icon.png")
    
    # Tauri standard icons
    tauri_sizes = [
        ("32x32.png", 32),
        ("128x128.png", 128),
        ("128x128@2x.png", 256),
        ("Square30x30Logo.png", 30),
        ("Square44x44Logo.png", 44),
        ("Square71x71Logo.png", 71),
        ("Square89x89Logo.png", 89),
        ("Square107x107Logo.png", 107),
        ("Square142x142Logo.png", 142),
        ("Square150x150Logo.png", 150),
        ("Square284x284Logo.png", 284),
        ("Square310x310Logo.png", 310),
        ("StoreLogo.png", 50),
    ]
    for fname, sz in tauri_sizes:
        icon = create_calm_icon(size=sz)
        icon.save(os.path.join("src-tauri/icons", fname))
        
    # Also create ICO if possible
    try:
        ico_sizes = [(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
        master.save("src-tauri/icons/icon.ico", format="ICO", sizes=ico_sizes)
    except Exception as e:
        print("ICO creation notice:", e)

    # Android mipmaps
    android_res_dir = "src-tauri/gen/android/app/src/main/res"
    if os.path.exists(android_res_dir):
        mipmap_configs = [
            ("mipmap-mdpi", 48, 108),
            ("mipmap-hdpi", 72, 162),
            ("mipmap-xhdpi", 96, 216),
            ("mipmap-xxhdpi", 144, 324),
            ("mipmap-xxxhdpi", 192, 432),
        ]
        for folder, icon_sz, fg_sz in mipmap_configs:
            fpath = os.path.join(android_res_dir, folder)
            os.makedirs(fpath, exist_ok=True)
            
            # Normal launcher icon
            create_calm_icon(size=icon_sz).save(os.path.join(fpath, "ic_launcher.png"))
            # Round launcher icon
            create_calm_icon(size=icon_sz, is_round=True).save(os.path.join(fpath, "ic_launcher_round.png"))
            # Foreground launcher icon
            create_calm_icon(size=fg_sz, is_foreground=True).save(os.path.join(fpath, "ic_launcher_foreground.png"))
            
        print("Android mipmap icons generated successfully!")
        
    print("All calm #369369 icons generated successfully!")

if __name__ == "__main__":
    generate_all_icons()
