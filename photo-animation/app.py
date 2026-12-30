"""
Application d'animation de photos réaliste
Utilise des modèles d'IA pour animer des photos de façon réaliste
Compatible avec Hugging Face Spaces
"""

import gradio as gr
import torch
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
import cv2
import os
import shutil
import subprocess
import tempfile
import time
import uuid
from typing import List, Optional, Tuple
import warnings
warnings.filterwarnings("ignore")

# Configuration
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

# Configuration du cache des modèles — Stability Matrix (Forge diffusers)
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(ROOT_DIR)
OUTPUT_DIR = os.environ.get("PHOTO_VIVANTE_OUTPUT_DIR", os.path.join(ROOT_DIR, "outputs"))
os.makedirs(OUTPUT_DIR, exist_ok=True)
_sm_default = os.path.join(
    os.path.expanduser("~"),
    "Documents", "StabilityMatrix-win-x64", "Data",
    "Models", "Diffusers",
)
MODELS_CACHE_DIR = (
    os.environ.get("IAHOME_SM_DIFFUSERS")
    or os.environ.get("IAHOME_SM_HF_CACHE")
    or os.environ.get("HF_HUB_CACHE")
    or (_sm_default if os.path.isdir(_sm_default) else os.path.join(PROJECT_ROOT, "ai-models-cache", "huggingface"))
)

os.environ["HF_HOME"] = MODELS_CACHE_DIR
os.environ["HUGGINGFACE_HUB_CACHE"] = MODELS_CACHE_DIR
os.environ["TRANSFORMERS_CACHE"] = MODELS_CACHE_DIR
os.environ.setdefault("IAHOME_SM_FORGE_DIFFUSERS", MODELS_CACHE_DIR)

print(f"[INFO] Cache des modeles configure: {MODELS_CACHE_DIR}")

# Essayer d'importer diffusers, utiliser fallback si non disponible
DIFFUSERS_AVAILABLE = False
StableDiffusionImg2ImgPipeline = None

try:
    # Désactiver xformers pour éviter les erreurs de DLL
    os.environ["XFORMERS_DISABLED"] = "1"
    os.environ["DIFFUSERS_NO_ADAPTER"] = "1"
    from diffusers import StableDiffusionImg2ImgPipeline
    DIFFUSERS_AVAILABLE = True
    print("[OK] Diffusers disponible")
except Exception as e:
    DIFFUSERS_AVAILABLE = False
    StableDiffusionImg2ImgPipeline = None
    print(f"[WARNING] Diffusers non disponible ({type(e).__name__}), utilisation du mode fallback")
    print("   L'application fonctionnera avec OpenCV pour l'animation")

class PhotoAnimator:
    """Classe pour animer des photos de façon réaliste"""
    
    def __init__(self):
        self.pipeline = None
        self.device = DEVICE
        self.use_diffusers = DIFFUSERS_AVAILABLE
        if self.use_diffusers:
            self._load_model()
    
    def _load_model(self):
        """Charge le modèle d'animation"""
        if not self.use_diffusers:
            return
            
        try:
            print(f"Chargement du modèle sur {self.device}...")
            # Utilisation d'un modèle Img2Img pour l'animation
            model_id = "runwayml/stable-diffusion-v1-5"
            
            # Utiliser le cache personnalisé
            cache_dir = MODELS_CACHE_DIR
            
            print(f"[INFO] Utilisation du cache: {cache_dir}")
            
            self.pipeline = StableDiffusionImg2ImgPipeline.from_pretrained(
                model_id,
                cache_dir=cache_dir,
                torch_dtype=torch.float16 if self.device == "cuda" else torch.float32,
                safety_checker=None,
                requires_safety_checker=False
            )
            self.pipeline = self.pipeline.to(self.device)
            if self.device == "cuda":
                self.pipeline.enable_attention_slicing()
                self.pipeline.enable_model_cpu_offload()
            print("[OK] Modele charge avec succes depuis le cache!")
        except Exception as e:
            print(f"[ERREUR] Erreur lors du chargement du modele: {e}")
            import traceback
            traceback.print_exc()
            print("Utilisation d'un mode de fallback...")
            self.pipeline = None
            self.use_diffusers = False
    
    def animate_photo(
        self,
        image: Image.Image,
        animation_type: str = "subtle",
        strength: float = 0.5,
        num_frames: int = 8
    ) -> Image.Image:
        """
        Anime une photo de façon réaliste
        
        Args:
            image: Image PIL à animer
            animation_type: Type d'animation ("subtle", "moderate", "strong")
            strength: Force de l'animation (0.0 à 1.0)
            num_frames: Nombre de frames pour l'animation
        
        Returns:
            Image animée avec effet de mouvement
        """
        # Convertir l'image en format approprié
        image = image.convert("RGB")
        original_size = image.size
        
        # Utiliser le pipeline si disponible, sinon fallback
        if self.pipeline is not None and self.use_diffusers:
            try:
                # Ajuster la taille si nécessaire (limite pour la mémoire)
                max_size = 768
                width, height = image.size
                if width > max_size or height > max_size:
                    ratio = min(max_size / width, max_size / height)
                    new_width = int(width * ratio)
                    new_height = int(height * ratio)
                    resized_image = image.resize((new_width, new_height), Image.LANCZOS)
                else:
                    resized_image = image
                
                # Créer un prompt pour l'animation
                prompts = {
                    "subtle": "realistic photo, natural movement, subtle animation, high quality, detailed",
                    "moderate": "realistic photo, gentle motion, smooth animation, high quality, detailed",
                    "strong": "realistic photo, dynamic movement, animated, high quality, detailed"
                }
                
                prompt = prompts.get(animation_type, prompts["subtle"])
                negative_prompt = "blurry, distorted, low quality, artifacts, deformed, ugly"
                
                # Générer une version animée
                result = self.pipeline(
                    prompt=prompt,
                    image=resized_image,
                    num_inference_steps=25,
                    guidance_scale=7.5,
                    strength=min(strength, 0.8),  # Limiter la force pour préserver l'original
                    negative_prompt=negative_prompt
                ).images[0]
                
                # Redimensionner au format original
                if result.size != original_size:
                    result = result.resize(original_size, Image.LANCZOS)
                
                # Appliquer un post-traitement pour améliorer la qualité
                result = self._post_process(result, image)
                
                return result
                
            except Exception as e:
                print(f"Erreur lors de l'animation avec diffusers: {e}")
                return self._fallback_animation(image, animation_type, strength)
        else:
            # Mode fallback: applique un effet de mouvement réaliste
            return self._fallback_animation(image, animation_type, strength)
    
    def _fallback_animation(self, image: Image.Image, animation_type: str, strength: float) -> Image.Image:
        """Méthode de fallback utilisant OpenCV et PIL pour créer un effet d'animation réaliste"""
        try:
            # Convertir PIL en numpy
            img_array = np.array(image.convert("RGB"))
            original = img_array.copy()
            
            # Créer un effet de mouvement réaliste
            if animation_type == "subtle":
                # Légère translation avec blur motion subtil
                tx, ty = int(3 * strength), int(2 * strength)
                M = np.float32([[1, 0, tx], [0, 1, ty]])
                moved = cv2.warpAffine(img_array, M, (img_array.shape[1], img_array.shape[0]), 
                                      borderMode=cv2.BORDER_REPLICATE)
                # Légère amélioration de contraste et saturation
                result_array = self._enhance_image(moved, strength * 0.3)
                
            elif animation_type == "moderate":
                # Rotation légère avec translation
                center = (img_array.shape[1] // 2, img_array.shape[0] // 2)
                angle = 0.8 * strength
                M = cv2.getRotationMatrix2D(center, angle, 1.0)
                rotated = cv2.warpAffine(img_array, M, (img_array.shape[1], img_array.shape[0]),
                                        borderMode=cv2.BORDER_REPLICATE)
                # Translation supplémentaire
                tx, ty = int(5 * strength), int(3 * strength)
                M2 = np.float32([[1, 0, tx], [0, 1, ty]])
                moved = cv2.warpAffine(rotated, M2, (img_array.shape[1], img_array.shape[0]),
                                      borderMode=cv2.BORDER_REPLICATE)
                result_array = self._enhance_image(moved, strength * 0.5)
                
            else:  # strong
                # Combinaison de rotation, translation et effets visuels
                center = (img_array.shape[1] // 2, img_array.shape[0] // 2)
                angle = 1.5 * strength
                M = cv2.getRotationMatrix2D(center, angle, 1.0)
                rotated = cv2.warpAffine(img_array, M, (img_array.shape[1], img_array.shape[0]),
                                        borderMode=cv2.BORDER_REPLICATE)
                tx, ty = int(8 * strength), int(5 * strength)
                M2 = np.float32([[1, 0, tx], [0, 1, ty]])
                moved = cv2.warpAffine(rotated, M2, (img_array.shape[1], img_array.shape[0]),
                                      borderMode=cv2.BORDER_REPLICATE)
                result_array = self._enhance_image(moved, strength * 0.7)
            
            # Mélanger avec l'original pour préserver la qualité
            blend_factor = 0.85
            result_array = (blend_factor * result_array + (1 - blend_factor) * original).astype(np.uint8)
            
            # Convertir back en PIL
            result = Image.fromarray(result_array)
            return result
            
        except Exception as e:
            print(f"Erreur dans le fallback: {e}")
            return image
    
    def _enhance_image(self, img_array: np.ndarray, factor: float) -> np.ndarray:
        """Améliore l'image avec contraste et saturation"""
        try:
            # Conversion BGR pour OpenCV
            img_bgr = cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)
            
            # Ajuster la luminosité et le contraste
            alpha = 1.0 + factor * 0.2  # Contraste
            beta = factor * 10  # Luminosité
            enhanced = cv2.convertScaleAbs(img_bgr, alpha=alpha, beta=beta)
            
            # Ajuster la saturation
            hsv = cv2.cvtColor(enhanced, cv2.COLOR_BGR2HSV)
            hsv[:, :, 1] = cv2.multiply(hsv[:, :, 1], 1.0 + factor * 0.3)
            enhanced = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
            
            # Reconvertir en RGB
            return cv2.cvtColor(enhanced, cv2.COLOR_BGR2RGB)
        except:
            return img_array
    
    def _post_process(self, result: Image.Image, original: Image.Image) -> Image.Image:
        """Post-traitement pour améliorer la qualité"""
        try:
            # S'assurer que les tailles correspondent
            if result.size != original.size:
                original = original.resize(result.size, Image.LANCZOS)
            
            # Mélanger avec l'original pour préserver les détails
            result_array = np.array(result).astype(np.float32)
            original_array = np.array(original).astype(np.float32)
            
            # Blend 75% résultat, 25% original pour préserver les détails
            blended = (0.75 * result_array + 0.25 * original_array).astype(np.uint8)
            
            # Amélioration légère de la netteté
            result_pil = Image.fromarray(blended)
            enhancer = ImageEnhance.Sharpness(result_pil)
            result_pil = enhancer.enhance(1.1)
            
            return result_pil
        except Exception as e:
            print(f"Erreur dans post_process: {e}")
            return result

    def render_loop_frames(
        self,
        image: Image.Image,
        animation_type: str,
        strength: float,
        num_frames: int,
    ) -> List[Image.Image]:
        """Génère une boucle courte (parallax / respiration) frame par frame."""
        image = image.convert("RGB")
        max_side = 1024
        w, h = image.size
        if max(w, h) > max_side:
            ratio = max_side / max(w, h)
            image = image.resize((int(w * ratio), int(h * ratio)), Image.LANCZOS)
        base = np.array(image)
        h, w = base.shape[:2]
        motion = {
            "subtle": (5.0, 0.7),
            "moderate": (9.0, 1.2),
            "strong": (14.0, 2.0),
        }
        amp, rot_amp = motion.get(animation_type, motion["subtle"])
        amp *= max(0.1, min(1.0, strength))
        rot_amp *= max(0.1, min(1.0, strength))
        n = max(4, min(24, int(num_frames)))
        frames: List[Image.Image] = []
        for i in range(n):
            t = 2 * np.pi * i / n
            tx = int(amp * np.sin(t))
            ty = int(amp * 0.55 * np.cos(t))
            angle = rot_amp * np.sin(t + 0.4)
            center = (w // 2, h // 2)
            m = cv2.getRotationMatrix2D(center, angle, 1.0)
            m[0, 2] += tx
            m[1, 2] += ty
            warped = cv2.warpAffine(
                base, m, (w, h), borderMode=cv2.BORDER_REFLECT101
            )
            scale = 1.0 + 0.012 * strength * np.sin(t * 2)
            if abs(scale - 1.0) > 0.0005:
                ms = cv2.getRotationMatrix2D(center, 0, scale)
                warped = cv2.warpAffine(
                    warped, ms, (w, h), borderMode=cv2.BORDER_REFLECT101
                )
            blend = (0.9 * warped.astype(np.float32) + 0.1 * base.astype(np.float32)).astype(
                np.uint8
            )
            frames.append(Image.fromarray(blend))
        return frames

    def render_ia_blend_frames(
        self,
        image: Image.Image,
        animation_type: str,
        strength: float,
        num_frames: int,
    ) -> List[Image.Image]:
        """Mouvement cinématique + une passe SD img2img au centre (effet « photo vivante »)."""
        frames = self.render_loop_frames(
            image, animation_type, strength * 0.85, num_frames
        )
        if not self.pipeline or not self.use_diffusers:
            return frames
        try:
            sd_strength = min(0.6, max(0.25, strength + 0.08))
            key = self.animate_photo(image, animation_type, sd_strength)
        except Exception as exc:
            print(f"[WARN] Passe IA ignoree: {exc}")
            return frames
        n = len(frames)
        for i, frame in enumerate(frames):
            t = i / max(n - 1, 1)
            weight = float(np.exp(-((t - 0.5) ** 2) * 10)) * min(1.0, strength + 0.12)
            if weight > 0.03:
                frames[i] = Image.blend(frame, key, weight)
        return frames


ANIM_FPS = 8


def _media_url(path: str) -> str:
    return "/media/" + os.path.basename(path)


def _result_preview_html(gif_path: str, download_path: str, fmt: str) -> str:
    gif_url = _media_url(gif_path)
    dl_url = _media_url(download_path)
    kind = "MP4" if fmt == "mp4" else "GIF"
    name = os.path.basename(download_path)
    return (
        '<div style="text-align:center;line-height:1.4;">'
        f'<img src="{gif_url}" alt="Animation" '
        'style="width:100%;max-height:380px;object-fit:contain;'
        'border-radius:8px;background:#0f172a;" />'
        f'<p style="margin:14px 0 0;">'
        f'<a href="{dl_url}" download="{name}" '
        'style="font-weight:600;text-decoration:underline;">'
        f"Télécharger {kind}</a> · {name}</p></div>"
    )


def _even_video_frame(img: Image.Image) -> Image.Image:
    """libx264 + yuv420p exige largeur/hauteur paires (sinon ffmpeg exit 187)."""
    w, h = img.size
    ew = w - (w % 2)
    eh = h - (h % 2)
    ew = max(ew, 2)
    eh = max(eh, 2)
    if (ew, eh) == (w, h):
        return img
    return img.crop((0, 0, ew, eh))


def _publish_output(temp_path: str, ext: str) -> str:
    """Gradio n’expose pas les fichiers sous /tmp — copie vers outputs/."""
    final_path = os.path.join(
        OUTPUT_DIR, f"anim_{int(time.time())}_{uuid.uuid4().hex[:8]}.{ext}"
    )
    shutil.copy2(temp_path, final_path)
    return final_path


def _write_mp4(frames: List[Image.Image], fps: int = 8) -> str:
    if not frames:
        raise ValueError("Aucune image à encoder")

    work_dir = tempfile.mkdtemp(prefix="photo_vivante_")
    seq_dir = os.path.join(work_dir, "seq")
    os.makedirs(seq_dir, exist_ok=True)
    for i, frame in enumerate(frames):
        _even_video_frame(frame.convert("RGB")).save(
            os.path.join(seq_dir, f"frame_{i:04d}.png")
        )
    temp_mp4 = os.path.join(work_dir, "animation.mp4")
    pattern = os.path.join(seq_dir, "frame_%04d.png")
    attempts = [
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-framerate",
            str(fps),
            "-i",
            pattern,
            "-vf",
            "scale=trunc(iw/2)*2:trunc(ih/2)*2",
            "-c:v",
            "libx264",
            "-preset",
            "fast",
            "-pix_fmt",
            "yuv420p",
            "-profile:v",
            "baseline",
            "-level",
            "3.1",
            "-movflags",
            "+faststart",
            temp_mp4,
        ],
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-framerate",
            str(fps),
            "-i",
            pattern,
            "-c:v",
            "mpeg4",
            "-q:v",
            "4",
            temp_mp4,
        ],
    ]
    last_err = ""
    for cmd in attempts:
        proc = subprocess.run(cmd, capture_output=True, text=True)
        if proc.returncode == 0 and os.path.isfile(temp_mp4):
            return _publish_output(temp_mp4, "mp4")
        last_err = (proc.stderr or proc.stdout or "").strip() or f"code {proc.returncode}"
    raise subprocess.CalledProcessError(1, attempts[0], last_err)


def _write_gif(frames: List[Image.Image], fps: int = 8) -> str:
    work_dir = tempfile.mkdtemp(prefix="photo_vivante_gif_")
    temp_gif = os.path.join(work_dir, "animation.gif")
    duration_ms = max(60, int(1000 / max(fps, 1)))
    sized = [f.convert("P", palette=Image.ADAPTIVE, colors=256) for f in frames]
    sized[0].save(
        temp_gif,
        save_all=True,
        append_images=sized[1:],
        duration=duration_ms,
        loop=0,
        optimize=True,
    )
    return _publish_output(temp_gif, "gif")


# Initialiser l'animateur
animator = PhotoAnimator()

PV_CUSTOM_CSS = """
.gradio-container { max-width: 1180px !important; margin: 0 auto 2rem !important; }
#col-input, #col-output { min-width: 260px !important; }
#animate-cta { margin: 0.75rem 0 0.5rem !important; position: sticky !important; bottom: 8px !important; z-index: 50 !important; }
#animate-cta .primary { width: 100% !important; min-height: 3.25rem !important; font-size: 1.1rem !important; font-weight: 600 !important; }
#pv-settings { gap: 0.5rem !important; }
footer { display: none !important; }
"""


def animate_image(
    image: Optional[Image.Image],
    animation_type: str,
    strength: float,
    num_frames: int,
    output_format: str,
    engine: str,
) -> Tuple[str, str]:
    """
    Fonction principale pour l'interface Gradio
    
    Args:
        image: Image à animer
        animation_type: Type d'animation
        strength: Force de l'animation
        num_frames: Nombre de frames
    
    Returns:
        Tuple (image animée, message de statut)
    """
    if image is None:
        return "", "⚠️ Veuillez télécharger une image"

    fmt = (output_format or "mp4").lower()
    if fmt not in ("mp4", "gif"):
        fmt = "mp4"
    eng = (engine or "cinematic").lower()

    try:
        if eng == "ia_sd":
            frames = animator.render_ia_blend_frames(
                image=image,
                animation_type=animation_type,
                strength=strength,
                num_frames=num_frames,
            )
            engine_label = "IA (Stable Diffusion + mouvement)"
        else:
            frames = animator.render_loop_frames(
                image=image,
                animation_type=animation_type,
                strength=strength,
                num_frames=num_frames,
            )
            engine_label = "Cinématique"

        fps = ANIM_FPS
        duration = len(frames) / fps
        preview_gif = _write_gif(frames, fps=fps)

        if fmt == "gif":
            html = _result_preview_html(preview_gif, preview_gif, "gif")
            return html, f"✅ GIF — {engine_label} ({len(frames)} images, ~{duration:.1f} s)"

        mp4_path = _write_mp4(frames, fps=fps)
        html = _result_preview_html(preview_gif, mp4_path, "mp4")
        return html, f"✅ MP4 — {engine_label} (aperçu + téléchargement, ~{duration:.1f} s)"

    except subprocess.CalledProcessError as e:
        detail = (e.stderr or str(e.output) or str(e)).strip()
        if len(detail) > 400:
            detail = detail[:400] + "…"
        error_msg = f"❌ Encodage vidéo impossible (ffmpeg): {detail or e}"
        print(error_msg)
        return "", error_msg
    except Exception as e:
        error_msg = f"❌ Erreur: {str(e)}"
        print(error_msg)
        return "", error_msg


# Interface Gradio
def create_interface():
    """Crée l'interface Gradio"""
    
    with gr.Blocks(
        title="Animation de Photos Réaliste",
        theme=gr.themes.Soft(),
        css=PV_CUSTOM_CSS,
    ) as demo:
        gr.Markdown(
            """
            # 🎬 Animation de photos réaliste

            Courte **boucle vidéo** (MP4 ou GIF) à partir d’une photo : mouvement type parallax / respiration,
            export prêt à partager (~2 secondes).
            """
        )

        with gr.Row(equal_height=True):
            with gr.Column(scale=1, elem_id="col-input"):
                input_image = gr.Image(
                    label="📷 Photo à animer",
                    type="pil",
                    height=300,
                )
            with gr.Column(scale=1, elem_id="col-output"):
                output_preview = gr.HTML(
                    label="🎬 Aperçu & téléchargement",
                    value="<p style='color:#64748b;text-align:center;padding:2rem 0;'>"
                    "L’animation s’affichera ici.</p>",
                )

        with gr.Row(elem_id="pv-settings"):
            with gr.Column(scale=2, min_width=200):
                engine = gr.Radio(
                    choices=[
                        ("Cinématique (rapide)", "cinematic"),
                        ("IA — Stable Diffusion hybride", "ia_sd"),
                    ],
                    value="cinematic",
                    label="Moteur",
                    info="IA : plus lent (CPU/GPU), rendu plus « vivant »",
                )
            with gr.Column(scale=2, min_width=180):
                animation_type = gr.Radio(
                    choices=[
                        ("subtle — léger", "subtle"),
                        ("moderate — modéré", "moderate"),
                        ("strong — prononcé", "strong"),
                    ],
                    value="subtle",
                    label="Type d'animation",
                )
            with gr.Column(scale=2, min_width=160):
                output_format = gr.Radio(
                    choices=[
                        ("mp4 — qualité", "mp4"),
                        ("gif — léger", "gif"),
                    ],
                    value="mp4",
                    label="Format de sortie",
                )
            with gr.Column(scale=2, min_width=200):
                strength = gr.Slider(
                    minimum=0.1,
                    maximum=1.0,
                    value=0.5,
                    step=0.05,
                    label="Force de l'animation",
                )
            with gr.Column(scale=2, min_width=200):
                num_frames = gr.Slider(
                    minimum=4,
                    maximum=16,
                    value=8,
                    step=1,
                    label="Nombre de frames",
                    info="~2 s de boucle",
                )

        with gr.Row(elem_id="animate-cta"):
            animate_btn = gr.Button(
                "✨ Animer la photo",
                variant="primary",
                size="lg",
                scale=1,
            )

        status = gr.Textbox(
            label="Statut",
            value="En attente d'une image...",
            interactive=False,
            lines=1,
            max_lines=2,
        )

        animate_btn.click(
            fn=animate_image,
            inputs=[
                input_image,
                animation_type,
                strength,
                num_frames,
                output_format,
                engine,
            ],
            outputs=[output_preview, status],
            queue=False,
        )

        def _on_upload(img):
            return "✅ Image chargée — prêt à animer." if img is not None else "En attente d'une image..."

        input_image.upload(
            fn=_on_upload,
            inputs=[input_image],
            outputs=[status],
            queue=False,
        )

    return demo


# Lancer l'application
if __name__ == "__main__":
    print("\n" + "=" * 60)
    print("Demarrage de l'application d'animation de photos...")
    print("=" * 60)
    try:
        import uvicorn
        from fastapi import FastAPI
        from starlette.staticfiles import StaticFiles

        server_port = int(os.environ.get("PHOTOBOOTH_PORT", os.environ.get("GRADIO_SERVER_PORT", "7887")))
        server_host = os.environ.get("GRADIO_SERVER_NAME", "0.0.0.0")
        demo = create_interface()
        print("\n[INFO] Interface creee avec succes")
        print("[INFO] Demarrage du serveur Gradio...")
        print(f"[INFO] L'application sera accessible sur: http://localhost:{server_port}")
        print("=" * 60 + "\n")
        os.environ.setdefault("GRADIO_ANALYTICS_ENABLED", "false")

        fastapi_app = FastAPI()
        fastapi_app.mount(
            "/media",
            StaticFiles(directory=OUTPUT_DIR),
            name="photo_vivante_media",
        )
        app = gr.mount_gradio_app(fastapi_app, demo, path="/")
        uvicorn.run(app, host=server_host, port=server_port)
    except Exception as e:
        print(f"\n[ERREUR] Impossible de demarrer l'application: {e}")
        import traceback
        traceback.print_exc()
        if os.environ.get("PHOTOBOOTH_INTERACTIVE_EXIT") == "1":
            input("\nAppuyez sur Entree pour quitter...")
