plugins {
    kotlin("multiplatform") version "2.5.0"
}

group = "app.kiiro"

kotlin {
    jvm()
    js {
        outputModuleName = "domain"
        browser()
        useEsModules()
        binaries.library()
    }
    sourceSets {
        commonTest.dependencies {
            implementation(kotlin("test"))
        }
    }
}

tasks.register<Sync>("syncJs") {
    from(tasks.named("jsProductionLibraryCompileSync")) {
        include("*.mjs")
        filteringCharset = "UTF-8"
        filter { line -> line.takeUnless { it.startsWith("//# sourceMappingURL") } }
    }
    into(layout.projectDirectory.dir("js"))
    preserve {
        include("index.d.ts")
    }
}
