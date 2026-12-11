pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
        // GeckoView (o motor do Firefox para Android) é publicado pela Mozilla
        maven("https://maven.mozilla.org/maven2/")
    }
}
rootProject.name = "LizMobile"
include(":app")
