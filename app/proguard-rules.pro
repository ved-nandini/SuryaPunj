# Keep kotlinx.serialization classes
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class kotlinx.serialization.json.** {
    *** Companion;
}
-keepclasseswithmembers class kotlinx.serialization.json.** {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class org.jayatusuryapunj.suryapunj.model.**$$serializer { *; }
-keepclassmembers class org.jayatusuryapunj.suryapunj.model.** {
    *** Companion;
}
-keepclasseswithmembers class org.jayatusuryapunj.suryapunj.model.** {
    kotlinx.serialization.KSerializer serializer(...);
}
