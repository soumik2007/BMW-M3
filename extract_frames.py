import os
from PIL import Image
import time

# Configurations
GENERATIONS = {
    'e30': 'M3_E30_webp.webp',
    'e36': 'M3_E36_webp.webp',
    'e46': 'M3_E46_webp.webp',
    'e92': 'M3_E92_webp.webp',
    'f80': 'M3_F80_webp.webp',
    'g80': 'M3_G80_webp.webp',
}

OUTPUT_DIR = 'frames'
QUALITY = 82  # Optimal balance between maximum visual quality and fast load times

def main():
    print("Starting BMW M3 frame extraction process...")
    start_time = time.time()
    
    if not os.path.exists(OUTPUT_DIR):
        os.makedirs(OUTPUT_DIR)
        print(f"Created main output directory: {OUTPUT_DIR}")
        
    for gen, file_name in GENERATIONS.items():
        gen_dir = os.path.join(OUTPUT_DIR, gen)
        if not os.path.exists(gen_dir):
            os.makedirs(gen_dir)
            
        print(f"\nProcessing {gen.upper()} from '{file_name}'...")
        
        if not os.path.exists(file_name):
            print(f"Error: Source file '{file_name}' not found!")
            continue
            
        try:
            img = Image.open(file_name)
            frame_idx = 0
            
            gen_start_time = time.time()
            while True:
                out_path = os.path.join(gen_dir, f"frame_{frame_idx:03d}.webp")
                
                # Save the frame
                img.seek(frame_idx)
                img.save(out_path, 'WEBP', quality=QUALITY)
                
                frame_idx += 1
                try:
                    img.seek(img.tell() + 1)
                except EOFError:
                    break
                    
            gen_duration = time.time() - gen_start_time
            print(f"Completed {gen.upper()}: Extracted {frame_idx} frames in {gen_duration:.2f}s (Average {gen_duration/frame_idx:.3f}s per frame)")
            
        except Exception as e:
            print(f"Error processing {gen.upper()}: {e}")
            
    total_duration = time.time() - start_time
    print(f"\nFrame extraction complete! Total time: {total_duration:.2f}s")

if __name__ == '__main__':
    main()
