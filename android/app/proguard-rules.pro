# Supabase / Ktor
-keep class io.github.jan.supabase.** { *; }
-keep class io.ktor.** { *; }
-dontwarn io.ktor.**

# Kotlinx serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class kotlinx.serialization.json.** { *** Companion; }
-keepclasseswithmembers class kotlinx.serialization.json.** {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class com.vinayakmishra.afterburner.**$$serializer { *; }
-keepclassmembers class com.vinayakmishra.afterburner.** {
    *** Companion;
}
-keepclasseswithmembers class com.vinayakmishra.afterburner.** {
    kotlinx.serialization.KSerializer serializer(...);
}
