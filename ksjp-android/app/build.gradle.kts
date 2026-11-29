plugins {
    alias(libs.plugins.android.application)
}

android {
    namespace = "com.smktelkom.ksjp"
    compileSdk {
        version = release(37) {
            minorApiLevel = 1
        }
    }

    defaultConfig {
        applicationId = "com.smktelkom.ksjp"
        minSdk = 24
        targetSdk = 36
        versionCode = 6
        versionName = "1.2.3"

        buildConfigField("String", "DEFAULT_WIFI_BASE_URL", "\"https://ksjp-stematel-api.vercel.app/api/\"")
        buildConfigField("String", "EMULATOR_BASE_URL", "\"http://10.0.2.2:8000/api/\"")
        buildConfigField("String", "USB_ADB_BASE_URL", "\"http://127.0.0.1:8000/api/\"")

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            optimization {
                enable = false
            }
        }
    }

    buildFeatures {
        viewBinding = true
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.appcompat)
    implementation(libs.material)
    implementation(libs.androidx.activity.ktx)
    implementation(libs.androidx.constraintlayout)
    implementation(libs.androidx.fragment.ktx)
    implementation(libs.androidx.recyclerview)
    implementation(libs.androidx.swiperefreshlayout)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.retrofit)
    implementation(libs.retrofit.converter.gson)
    implementation(libs.okhttp.logging)

    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.espresso.core)
}
