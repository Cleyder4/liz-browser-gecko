plugins {
    // AGP 9 já traz o Kotlin embutido (o módulo app não aplica org.jetbrains.kotlin.android).
    // GeckoView 161 puxa androidx.core 1.19.1, que exige AGP 9.1+ e compileSdk 37.
    id("com.android.application") version "9.1.1" apply false
    // Só põe no classpath um Kotlin mais novo que o embutido no AGP 9.1 (2.2): o GeckoView 161
    // traz o kotlin-stdlib 2.4, que o compilador 2.2 não consegue ler.
    id("org.jetbrains.kotlin.android") version "2.4.21" apply false
}
