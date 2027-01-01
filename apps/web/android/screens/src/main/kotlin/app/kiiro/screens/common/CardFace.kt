package app.kiiro.screens.common

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.toRect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.kiiro.data.repository.Catalog
import app.kiiro.design.Corner
import app.kiiro.design.Kiiro
import app.kiiro.design.Skeleton
import app.kiiro.design.Text
import app.kiiro.design.Typography
import app.kiiro.design.loop
import app.kiiro.design.shimmer
import coil3.compose.AsyncImage
import kotlin.math.abs

val LocalCatalog = staticCompositionLocalOf { Catalog() }

const val CARD_RATIO = 1.586f
private const val RATIO_TOLERANCE = 0.07f
private val plastic = Color(0xFF1B1B1D)
private val print = Color(0xFFF6F5F1)
private val cardShape = object : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density) =
        Outline.Rounded(RoundRect(size.toRect(), CornerRadius(size.maxDimension * 0.04f)))
}

fun isCardShaped(ratio: Float): Boolean {
    val landscape = if (ratio < 1) 1 / ratio else ratio
    return abs(landscape / CARD_RATIO - 1) <= RATIO_TOLERANCE
}

private fun hueOf(text: String) = text.codePoints().toArray().fold(7) { hash, character -> (hash * 31 + character) % 360 }

private fun hsl(hue: Int, saturation: Float, lightness: Float, alpha: Float = 1f) =
    Color.hsl((hue % 360).toFloat(), saturation, lightness, alpha)

@Composable
fun CardFace(
    bankName: String,
    name: String,
    imageUrl: String?,
    catalogId: String?,
    modifier: Modifier = Modifier,
    lastFour: String? = null,
    thumbnail: Boolean = false,
    overlay: @Composable BoxScope.() -> Unit = {},
) {
    val listed = LocalCatalog.current.card(catalogId)
    val url = imageUrl ?: listed?.imageUrl
    val face = listed?.face?.takeIf { listed.imageUrl == url }
    var loaded by remember(url) { mutableStateOf(false) }
    var failed by remember(url) { mutableStateOf(false) }
    var naturalRatio by remember(url) { mutableFloatStateOf(CARD_RATIO) }
    val showsImage = url != null && !failed
    val ratio = if (showsImage) face?.ratio ?: naturalRatio else CARD_RATIO
    val isCard = isCardShaped(ratio)
    val shown by animateFloatAsState(if (loaded && showsImage) 1f else 0f, tween(500), label = "card")
    val frame = when {
        !isCard -> Modifier.fillMaxSize()
        ratio < 1 -> Modifier.fillMaxHeight().aspectRatio(1 / CARD_RATIO, matchHeightConstraintsFirst = true)
        else -> Modifier.fillMaxSize()
    }
    val tilt = rememberTilt()
    Box(modifier.aspectRatio(CARD_RATIO), contentAlignment = Alignment.Center) {
        Box(
            frame
                .tilted(tilt, if (thumbnail) 2.dp else 10.dp, cardShape.takeIf { isCard })
                .then(if (shown < 1f) Modifier.background(plastic) else Modifier),
        ) {
            if (shown < 1f) PrintedCard(bankName, name, thumbnail, 1 - shown)
            if (showsImage) {
                CroppedImage(
                    url = checkNotNull(url),
                    crop = face?.crop,
                    fills = isCard,
                    alpha = shown,
                    onLoad = {
                        naturalRatio = it
                        loaded = true
                    },
                    onError = { failed = true },
                )
                if (!loaded) CardShimmer()
            }
            if (!lastFour.isNullOrEmpty()) {
                Text(
                    "•••• $lastFour",
                    Modifier
                        .align(Alignment.BottomEnd)
                        .padding(8.dp)
                        .background(Color.Black.copy(alpha = 0.75f), Corner)
                        .padding(horizontal = 8.dp, vertical = 2.dp),
                    Kiiro.type.sm,
                    Color.White,
                )
            }
            overlay()
            if (isCard) Gloss(tilt)
        }
    }
}

@Composable
private fun CardShimmer() {
    val phase = loop(1_400)
    Box(Modifier.fillMaxSize().shimmer(Color.Transparent, Color.White.copy(alpha = 0.28f)) { phase.value })
}

@Composable
private fun CroppedImage(url: String, crop: List<Float>?, fills: Boolean, alpha: Float, onLoad: (Float) -> Unit, onError: () -> Unit) =
    BoxWithConstraints(Modifier.fillMaxSize()) {
        val (left, top, width, height) = crop ?: listOf(0f, 0f, 1f, 1f)
        val imageWidth = maxWidth / width
        val imageHeight = maxHeight / height
        AsyncImage(
            model = url,
            contentDescription = null,
            modifier = Modifier
                .align(Alignment.TopStart)
                .offset((imageWidth - maxWidth) / 2 - imageWidth * left, (imageHeight - maxHeight) / 2 - imageHeight * top)
                .requiredSize(imageWidth, imageHeight)
                .graphicsLayer { this.alpha = alpha },
            contentScale = if (fills) ContentScale.FillBounds else ContentScale.Fit,
            onSuccess = { onLoad(it.painter.intrinsicSize.run { this.width / this.height }) },
            onError = { onError() },
        )
    }

@Composable
private fun PrintedCard(bankName: String, name: String, thumbnail: Boolean, alpha: Float) {
    val hue = remember(bankName, name) { hueOf(bankName + name) }
    val marker = Kiiro.colors.marker
    BoxWithConstraints(
        Modifier.fillMaxSize().graphicsLayer { this.alpha = alpha }.drawWithCache {
            val base = Brush.linearGradient(listOf(hsl(hue, 0.45f, 0.3f), hsl(hue + 30, 0.5f, 0.13f)), Offset.Zero, Offset(size.width, size.height))
            val glow = Brush.radialGradient(
                listOf(hsl(hue + 50, 0.7f, 0.46f, 0.75f), Color.Transparent),
                Offset(size.width, 0f),
                size.width * 0.72f,
            )
            val stripe = Brush.linearGradient(
                0.62f to Color.Transparent,
                0.622f to marker.copy(alpha = 0.9f),
                0.65f to marker.copy(alpha = 0.9f),
                0.652f to Color.Transparent,
                start = Offset(0f, size.height * 0.37f),
                end = Offset(size.width, size.height * 0.63f),
            )
            onDrawBehind {
                drawRect(base)
                drawRect(glow)
                drawRect(stripe)
            }
        },
    ) {
        if (thumbnail) return@BoxWithConstraints
        Column(Modifier.fillMaxSize().padding(maxWidth * 0.08f), Arrangement.SpaceBetween) {
            Text(bankName, style = Kiiro.type.sm, color = print, maxLines = 1)
            Chip()
            Text(name, color = print, weight = Typography.Bold, maxLines = 2)
        }
    }
}

@Composable
private fun Chip() = Box(
    Modifier.fillMaxWidth(0.13f / 0.84f).aspectRatio(1.3f).drawWithCache {
        val metal = Brush.linearGradient(listOf(Color(0xFFF3E2A4), Color(0xFFB8964A)))
        val line = Size(size.width * 0.03f, size.height)
        onDrawBehind {
            drawRoundRect(metal, cornerRadius = CornerRadius(size.width * 0.18f))
            for (x in listOf(0.32f, 0.65f)) drawRect(Color.Black, Offset(size.width * x, 0f), line, alpha = 0.35f)
        }
    },
)

@Composable
fun BankLogo(code: String, modifier: Modifier = Modifier, size: Dp = 20.dp) {
    var loaded by remember(code) { mutableStateOf(false) }
    var failed by remember(code) { mutableStateOf(code.isEmpty()) }
    if (failed) return
    Box(modifier.size(size).clip(Corner)) {
        if (!loaded) Skeleton(Modifier.fillMaxSize())
        AsyncImage(
            model = "file:///android_asset/public/bank-logos/$code.jpg",
            contentDescription = null,
            modifier = Modifier.fillMaxSize(),
            onSuccess = { loaded = true },
            onError = { failed = true },
        )
    }
}
