plugins {
    id("com.android.library")
    alias(libs.plugins.compose)
}

android {
    namespace = "app.kiiro.design"
    compileSdk {
        version = release(37) {
            minorApiLevel = 1
        }
    }
    defaultConfig {
        minSdk = 26
    }
    buildFeatures {
        compose = true
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
    }
}

dependencies {
    api(platform(libs.compose.bom))
    api(libs.compose.foundation)
    api(libs.compose.ui)
    implementation(libs.compose.google.fonts)
    implementation(libs.compose.ripple)
    implementation(libs.activity.compose)
    implementation(libs.domain)
    implementation(libs.core)
    testImplementation(libs.junit)
}
