import asyncio
import json
import os
import sys
import subprocess
import edge_tts

async def synthesize_scene_audio(text: str, output_audio_path: str, voice: str = "ko-KR-SunHiNeural") -> dict:
    """
    단일 씬의 내레이션 텍스트를 음성(MP3)으로 합성하고 실제 오디오 길이 및 SRT/VTT 자막을 생성합니다.
    """
    os.makedirs(os.path.dirname(os.path.abspath(output_audio_path)), exist_ok=True)
    srt_path = output_audio_path.rsplit(".", 1)[0] + ".srt"
    vtt_path = output_audio_path.rsplit(".", 1)[0] + ".vtt"

    communicate = edge_tts.Communicate(text, voice)
    submaker = edge_tts.SubMaker()

    with open(output_audio_path, "wb") as file:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                file.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                submaker.feed(chunk)

    srt_content = submaker.get_srt()
    with open(srt_path, "w", encoding="utf-8") as srt_file:
        srt_file.write(srt_content)

    # SRT -> WebVTT 변환
    vtt_content = "WEBVTT\n\n" + srt_content.replace(",", ".")
    with open(vtt_path, "w", encoding="utf-8") as vtt_file:
        vtt_file.write(vtt_content)

    # ffprobe로 오디오 실제 길이(초) 정확히 측정
    cmd = [
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", output_audio_path
    ]
    try:
        res = subprocess.run(cmd, capture_output=True, text=True, check=True)
        duration = float(res.stdout.strip())
    except Exception as e:
        duration = 5.0

    return {
        "audio_path": output_audio_path,
        "srt_path": srt_path,
        "vtt_path": vtt_path,
        "duration": duration,
        "text": text
    }

async def main():
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Usage: python tts_helper.py <text_or_json> <output_path> [voice]"}))
        sys.exit(1)

    input_data = sys.argv[1]
    output_path = sys.argv[2]
    voice = sys.argv[3] if len(sys.argv) > 3 else "ko-KR-SunHiNeural"

    try:
        # JSON 파일 경로이거나 JSON 문자열인 경우 처리
        if os.path.isfile(input_data):
            with open(input_data, "r", encoding="utf-8") as f:
                scenes_data = json.load(f)
        elif input_data.startswith("[") or input_data.startswith("{"):
            scenes_data = json.loads(input_data)
        else:
            scenes_data = None

        if scenes_data is not None:
            if isinstance(scenes_data, dict) and "scenes" in scenes_data:
                scenes_list = scenes_data["scenes"]
            elif isinstance(scenes_data, list):
                scenes_list = scenes_data
            else:
                scenes_list = [scenes_data]

            results = []
            os.makedirs(output_path, exist_ok=True)
            for idx, item in enumerate(scenes_list):
                scene_id = item.get("id", f"scene-{idx+1:02d}")
                text = item.get("narration", "")
                scene_audio_path = os.path.join(output_path, f"{scene_id}.mp3")
                res = await synthesize_scene_audio(text, scene_audio_path, voice)
                res["id"] = scene_id
                results.append(res)
            print(json.dumps({"success": True, "results": results}, ensure_ascii=False))
        else:
            res = await synthesize_scene_audio(input_data, output_path, voice)
            print(json.dumps({"success": True, "result": res}, ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}, ensure_ascii=False))
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())
