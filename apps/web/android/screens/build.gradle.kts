plugins {
    id("com.android.library")
    alias(libs.plugins.compose)
    alias(libs.plugins.serialization)
    alias(libs.plugins.ksp)
    alias(libs.plugins.hilt)
}

android {
    namespace = "app.kiiro.screens"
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
    api(project(":data"))
    implementation(project(":design"))
    implementation(libs.activity.compose)
    implementation(libs.biometric)
    implementation(libs.core)
    implementation(libs.fragment)
    implementation(libs.coil.compose)
    implementation(libs.coil.ktor)
    implementation(libs.ktor.okhttp)
    implementation(libs.hilt.android)
    implementation(libs.hilt.viewmodel)
    implementation(libs.lifecycle.compose)
    implementation(libs.lifecycle.navigation3)
    implementation(libs.navigation3.runtime)
    implementation(libs.navigation3.ui)
    implementation(libs.scanner)
    implementation(libs.zxing)
    ksp(libs.hilt.compiler)
    testImplementation(libs.junit)
}
