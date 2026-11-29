package org.jayatusuryapunj.suryapunj.data

import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.model.CoreValueItem
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.OrganizationSegment

object OrganizationsData {
    val primaryLogoRes: Int = R.drawable.logo_sanstha_primary
    const val NAME_HI = "जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर"
    const val NAME_EN = "Jayatu Surya Punj Jan Kalyan Bahu Aayami Sanstha, Shahpur"
    const val MOTTO_HI = "सत्कर्म कुरु • संगठन • संस्कार • समर्पण • सम्मान"
    const val MOTTO_EN = "Satkarma Kuru • Sangathan • Sanskar • Samarpan • Samman"
    const val POSITIVE_QUOTE_HI = "“सेवा, संस्कार और सहयोग के संग — समाज कल्याण एवं उज्ज्वल भविष्य की ओर एक संकल्पित कदम।”"
    const val POSITIVE_QUOTE_EN = "“With Seva, Sanskar, and Sahyog — a dedicated step toward social welfare and a brighter future.”"

    val coreValues: List<CoreValueItem> = listOf(
        CoreValueItem("seva", "सेवा", "Seva", R.drawable.logo_val_seva),
        CoreValueItem("sankalp", "संकल्प", "Sankalp", R.drawable.logo_val_sankalp),
        CoreValueItem("sahyog", "सहयोग", "Sahyog", R.drawable.logo_val_sahyog),
        CoreValueItem("samarpan", "समर्पण", "Samarpan", R.drawable.logo_val_samarpan)
    )

    val karmaSegment = OrganizationSegment(
        id = "karma",
        order = 0,
        featured = true,
        clickable = true,
        logoRes = R.drawable.logo_karma_emblem,
        nameHi = "कर्मा — क्षत्रिय राजपूत एकता सम्मेलन",
        nameEn = "Karma — Kshatriya Rajput Ekta Sammelan",
        locationHi = "शाहपुर, जिला- बुरहानपुर (म.प्र.)",
        locationEn = "Shahpur, Dist. Burhanpur (M.P.)",
        categoryHi = "सामाजिक प्रकल्प • 13 दिसंबर 2026",
        categoryEn = "Social Initiative • 13 Dec 2026",
        taglineHi = "मेधावी छात्र सम्मान • विवाह योग्य युवक-युवती परिचय सम्मेलन • समाज गौरव सम्मान",
        taglineEn = "Meritorious Student Awards • Matrimonial Introduction • Samaj Gaurav Honour"
    )

    val otherSegments: List<OrganizationSegment> = listOf(
        OrganizationSegment(
            id = "sea",
            order = 1,
            clickable = true,
            logoRes = R.drawable.logo_sea,
            nameHi = "सूर्यापुंज एजुकेशनल एकेडमी",
            nameEn = "Surya Punj Educational Academy",
            locationHi = "शाहपुर",
            locationEn = "Shahpur",
            categoryHi = "प्रोफेशनल प्राइमरी, मिडिल एवं हायर सेकेंडरी स्कूल",
            categoryEn = "Primary, Middle & Senior Secondary School",
            taglineHi = "संस्कारयुक्त आधुनिक एवं अनुशासित विद्यालयी शिक्षा",
            taglineEn = "Structured, value-based modern academic excellence"
        ),
        OrganizationSegment(
            id = "mothers-lap",
            order = 2,
            clickable = true,
            logoRes = R.drawable.logo_mothers_lap,
            nameHi = "मदर्स लैप इंटरनेशनल स्कूल",
            nameEn = "Mother's Lap International School",
            locationHi = "बुरहानपुर",
            locationEn = "Burhanpur",
            categoryHi = "प्ले स्कूल एवं बाल-मनोरंजन शिक्षा केंद्र",
            categoryEn = "Play School & Joyful Kids Learning",
            taglineHi = "रंग-बिरंगी गतिविधियों व खेल-खेल में नन्हे कदमों की शुरुआत",
            taglineEn = "Colorful, playful & joyful early childhood wonderland"
        ),
        OrganizationSegment(
            id = "vasudev-gaushala",
            order = 3,
            logoRes = R.drawable.logo_vasudev_gaushala,
            nameHi = "श्रीमद् वासुदेव गौशाला एवं अनुसंधान केंद्र",
            nameEn = "Shreemad Vasudev Gaushala Evam Anusandhan Kendra",
            locationHi = "शाहपुर",
            locationEn = "Shahpur",
            categoryHi = "गौ-सेवा एवं अनुसंधान",
            categoryEn = "Cow Welfare & Research",
            taglineHi = "देसी गौवंश संरक्षण, सेवा एवं पंचगव्य शोध",
            taglineEn = "Indigenous cow conservation and Panchagavya research"
        ),
        OrganizationSegment(
            id = "ved-nandini",
            order = 4,
            externalUrl = "https://vedanandini.org",
            logoRes = R.drawable.logo_ved_nandini,
            nameHi = "वेद नंदिनी",
            nameEn = "Ved Nandini",
            locationHi = "शाहपुर",
            locationEn = "Shahpur",
            categoryHi = "गौ-उत्पाद एवं धूपबत्ती",
            categoryEn = "Sacred Cow Products",
            taglineHi = "vedanandini.org पर शुद्ध प्राकृतिक गौ-उत्पाद",
            taglineEn = "Pure natural cow products via vedanandini.org"
        ),
        OrganizationSegment(
            id = "avdhoot-eco-care",
            order = 5,
            logoRes = null,
            nameHi = "अवधूत नंदनी इको केयर एलएलपी",
            nameEn = "Avdhoot Nandini Eco Care LLP",
            locationHi = "शाहपुर",
            locationEn = "Shahpur",
            categoryHi = "पर्यावरण संरक्षण",
            categoryEn = "Eco-Care & Sustainability",
            taglineHi = "हरित एवं पर्यावरण-अनुकूल पहल",
            taglineEn = "Green and sustainable eco-care initiatives"
        ),
        OrganizationSegment(
            id = "sfs",
            order = 6,
            logoRes = R.drawable.logo_sfs,
            nameHi = "सूर्य प्रसाद फ्यूलिंग स्टेशन",
            nameEn = "Surya Prasad Fueling Station",
            locationHi = "शाहपुर",
            locationEn = "Shahpur",
            categoryHi = "ऊर्जा एवं ईंधन सेवा",
            categoryEn = "Fuel & Energy Station",
            taglineHi = "शुद्ध ईंधन एवं विश्वसनीय यात्री सेवाएं",
            taglineEn = "Pure fuel & reliable highway services"
        ),
        OrganizationSegment(
            id = "riddhima-farms",
            order = 7,
            logoRes = R.drawable.logo_riddhima_farms,
            nameHi = "रिद्धिमा फार्म्स",
            nameEn = "Riddhima Farms",
            locationHi = "शाहपुर",
            locationEn = "Shahpur",
            categoryHi = "कृषि एवं उद्यानिकी",
            categoryEn = "Agriculture & Farming",
            taglineHi = "प्राकृतिक एवं आधुनिक कृषि प्रकल्प",
            taglineEn = "Natural and modern agriculture venture"
        ),
        OrganizationSegment(
            id = "abhyuday-developers",
            order = 8,
            logoRes = null,
            nameHi = "अभ्युदय डेवलपर्स",
            nameEn = "Abhyuday Developers",
            locationHi = "शाहपुर",
            locationEn = "Shahpur",
            categoryHi = "इंफ्रास्ट्रक्चर व निर्माण",
            categoryEn = "Real Estate & Infrastructure",
            taglineHi = "नियोजित आवासीय एवं व्यावसायिक विकास",
            taglineEn = "Planned residential and commercial development"
        ),
        OrganizationSegment(
            id = "rcc-group",
            order = 9,
            logoRes = R.drawable.logo_rcc_group,
            nameHi = "आरसीसी ग्रुप",
            nameEn = "RCC Group",
            locationHi = "बुरहानपुर",
            locationEn = "Burhanpur",
            categoryHi = "निर्माण एवं उद्यम",
            categoryEn = "Construction & Enterprise",
            taglineHi = "मजबूत निर्माण एवं व्यावसायिक सेवाएं",
            taglineEn = "Quality construction & enterprise solutions"
        ),
        OrganizationSegment(
            id = "vasundhara-bulk",
            order = 10,
            logoRes = R.drawable.logo_vasundhara_bulk,
            nameHi = "वसुंधरा बल्क कैरियर",
            nameEn = "Vasundhara Bulk Carrier",
            locationHi = "बुरहानपुर / शाहपुर",
            locationEn = "Burhanpur / Shahpur",
            categoryHi = "लॉजिस्टिक्स एवं परिवहन",
            categoryEn = "Bulk Logistics & Transport",
            taglineHi = "सुरक्षित एवं समयबद्ध बल्क परिवहन सेवा",
            taglineEn = "Your faith is our path — reliable bulk transport"
        ),
        OrganizationSegment(
            id = "surya-easy-pay",
            order = 11,
            logoRes = R.drawable.logo_surya_easy_pay,
            nameHi = "सूर्या सर्विसेज़ ईज़ी पे",
            nameEn = "Surya Services Easy Pay",
            locationHi = "शाहपुर",
            locationEn = "Shahpur",
            categoryHi = "डिजिटल एवं उपयोगिता सेवाएं",
            categoryEn = "Digital & Utility Services",
            taglineHi = "सरल डिजिटल भुगतान एवं नागरिक सेवाएं",
            taglineEn = "Convenient digital payment & utility services"
        )
    )

    val allSegments: List<OrganizationSegment> = listOf(karmaSegment) + otherSegments

    fun findSegment(id: String): OrganizationSegment? =
        allSegments.firstOrNull { it.id == id }

    fun segmentDisplayName(id: String, lang: Language): String {
        if (id == "all") return if (lang == Language.HI) "सभी प्रकल्प (All Segments)" else "All Segments"
        val seg = findSegment(id) ?: return id
        return if (lang == Language.HI) seg.nameHi else seg.nameEn
    }

    val DEFAULT_STAFF_ROLE_PRESETS: List<Pair<String, String>> = listOf(
        "प्राचार्य / Principal" to "Principal / प्राचार्य",
        "वरिष्ठ शिक्षक / Senior Teacher" to "Senior Teacher / वरिष्ठ शिक्षक",
        "प्लेग्रुप शिक्षिका / Playgroup Teacher" to "Playgroup Teacher / प्लेग्रुप शिक्षिका",
        "प्रकल्प समन्वयक / Coordinator" to "Coordinator / समन्वयक",
        "लेखापाल / Accountant" to "Accountant / लेखापाल",
        "कार्यालय व प्रवेश प्रभारी / Office & Admissions" to "Office & Admissions / कार्यालय प्रभारी",
        "पर्यवेक्षक / Supervisor" to "Supervisor / पर्यवेक्षक"
    )
}
