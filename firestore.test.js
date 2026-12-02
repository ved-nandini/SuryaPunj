const { describe, it, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");
const firebase = require("firebase/compat/app");
require("firebase/compat/firestore");
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require("@firebase/rules-unit-testing");

const PROJECT_ID = "demo-no-project";
const DATABASE_ID = "ai-studio-android-suryapun-27cb0042-77b2-435b-9ec8-049148b7688d";

const pastDate = () => new Date(Date.now() - 1000);
const serverTs = () => firebase.firestore.FieldValue.serverTimestamp();
const SAMPLE_DATA_URI = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==";

let testEnv;

function dbFor(ctx) {
  return ctx.firestore({ databaseId: DATABASE_ID });
}

describe("SuryaPunj Firestore Security Rules", () => {
  before(async () => {
    const rules = fs.readFileSync("firestore.rules", "utf8");
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        host: "127.0.0.1",
        port: 8085,
        rules,
      },
    });
  });

  after(async () => {
    if (testEnv) {
      await testEnv.cleanup();
    }
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  it("denies all unauthenticated reads and writes", async () => {
    const unauth = dbFor(testEnv.unauthenticatedContext());
    await assertFails(unauth.collection("users").doc("u1").get());
    await assertFails(unauth.collection("appConfig").doc("karma").get());
    await assertFails(unauth.collection("karmaFeed").get());
    await assertFails(unauth.collection("karmaVideos").where("status", "==", "approved").get());
    await assertFails(unauth.collection("karmaSubmissions").where("submittedByUid", "==", "u1").get());
    await assertFails(unauth.collection("karmaPayments").where("uid", "==", "u1").get());
    await assertFails(unauth.collection("staffAttendance").where("uid", "==", "u1").get());
    await assertFails(
      unauth.collection("karmaFeed").doc("f1").set({
        titleHi: "Test",
        titleEn: "Test",
        bodyHi: "Body",
        bodyEn: "Body",
        tag: "event",
        pinned: false,
        authorName: "Anon",
        createdAt: pastDate(),
      })
    );
  });

  it("enforces user profile creation, PII isolation, and blocks role escalation and unverified email spoofing", async () => {
    const alice = dbFor(
      testEnv.authenticatedContext("alice-uid", {
        email: "alice@example.com",
        email_verified: true,
      })
    );
    const bob = dbFor(
      testEnv.authenticatedContext("bob-uid", {
        email: "bob@example.com",
        email_verified: true,
      })
    );
    const spoofedMaster = dbFor(
      testEnv.authenticatedContext("spoof-uid", {
        email: "breakingnewswala.com@gmail.com",
        email_verified: false,
      })
    );
    const realMaster = dbFor(
      testEnv.authenticatedContext("master-uid", {
        email: "breakingnewswala.com@gmail.com",
        email_verified: true,
      })
    );

    // Regular user valid create
    await assertSucceeds(
      alice.collection("users").doc("alice-uid").set({
        uid: "alice-uid",
        email: "alice@example.com",
        displayName: "Alice",
        role: "user",
        assignedSegments: [],
        karmaDirectoryPaid: false,
        language: "hi",
        createdAt: pastDate(),
      })
    );

    // Shadow-field injection denied
    await assertFails(
      bob.collection("users").doc("bob-uid").set({
        uid: "bob-uid",
        email: "bob@example.com",
        displayName: "Bob",
        role: "user",
        assignedSegments: [],
        karmaDirectoryPaid: false,
        language: "en",
        createdAt: pastDate(),
        isAdminBypass: true,
      })
    );

    // Self-escalation denied
    await assertFails(
      bob.collection("users").doc("bob-uid").set({
        uid: "bob-uid",
        email: "bob@example.com",
        displayName: "Bob",
        role: "master_admin",
        assignedSegments: ["all"],
        karmaDirectoryPaid: false,
        language: "en",
        createdAt: pastDate(),
      })
    );

    // Unverified email spoofing Master Admin denied
    await assertFails(
      spoofedMaster.collection("users").doc("spoof-uid").set({
        uid: "spoof-uid",
        email: "breakingnewswala.com@gmail.com",
        displayName: "Spoof",
        role: "master_admin",
        assignedSegments: ["all"],
        karmaDirectoryPaid: false,
        language: "hi",
        createdAt: pastDate(),
      })
    );

    // Verified runtime Master Admin bootstrap succeeds
    await assertSucceeds(
      realMaster.collection("users").doc("master-uid").set({
        uid: "master-uid",
        email: "breakingnewswala.com@gmail.com",
        displayName: "Master Admin",
        role: "master_admin",
        assignedSegments: ["all"],
        karmaDirectoryPaid: false,
        language: "hi",
        createdAt: pastDate(),
      })
    );

    // PII isolation: Bob cannot read Alice's profile or list users
    await assertFails(bob.collection("users").doc("alice-uid").get());
    await assertFails(bob.collection("users").get());

    // Owner allowed partial update (language)
    await assertSucceeds(
      alice.collection("users").doc("alice-uid").update({ language: "en" })
    );

    // Owner allowed partial update for onboarding / profile completion fields
    await assertSucceeds(
      alice.collection("users").doc("alice-uid").update({
        phone: "+91 9827391061",
        state: "Madhya Pradesh",
        district: "Burhanpur",
        city: "Shahpur",
        fullAddress: "Ward 4, Main Road, Shahpur, Burhanpur",
        interestedSegment: "karma",
        onboardingCompleted: true,
      })
    );

    // Owner allowed create with optional onboarding fields (role & karmaDirectoryPaid still enforced)
    await assertSucceeds(
      bob.collection("users").doc("bob-uid").set({
        uid: "bob-uid",
        email: "bob@example.com",
        displayName: "Bob",
        role: "user",
        assignedSegments: [],
        karmaDirectoryPaid: false,
        language: "en",
        createdAt: pastDate(),
        phone: "9827391062",
        state: "Madhya Pradesh",
        district: "Indore",
        city: "Indore",
        fullAddress: "Vijay Nagar, Indore",
        interestedSegment: "sea",
        onboardingCompleted: true,
      })
    );

    // Invalid onboarding fields (too short phone, wrong type, empty state) blocked
    await assertFails(
      alice.collection("users").doc("alice-uid").update({ phone: "12345" })
    );
    await assertFails(
      alice.collection("users").doc("alice-uid").update({ state: "" })
    );
    await assertFails(
      alice.collection("users").doc("alice-uid").update({ onboardingCompleted: "yes" })
    );

    // Owner blocked from self-unlocking directory or changing role (even alongside valid onboarding fields)
    await assertFails(
      alice.collection("users").doc("alice-uid").update({ karmaDirectoryPaid: true })
    );
    await assertFails(
      alice.collection("users").doc("alice-uid").update({ role: "admin" })
    );
    await assertFails(
      alice.collection("users").doc("alice-uid").update({
        onboardingCompleted: true,
        role: "admin",
      })
    );
    await assertFails(
      alice.collection("users").doc("alice-uid").update({
        phone: "9827391061",
        karmaDirectoryPaid: true,
      })
    );
    await assertFails(
      alice.collection("users").doc("alice-uid").update({
        city: "Indore",
        assignedSegments: ["all"],
      })
    );
  });

  it("allows Master Admin to manage roleAssignments, appConfig, and delegates Karma Admin", async () => {
    const master = dbFor(
      testEnv.authenticatedContext("master-uid", {
        email: "breakingnewswala.com@gmail.com",
        email_verified: true,
      })
    );
    const karmaAdmin = dbFor(
      testEnv.authenticatedContext("kadmin-uid", {
        email: "kadmin@example.com",
        email_verified: true,
      })
    );
    const regular = dbFor(
      testEnv.authenticatedContext("reg-uid", {
        email: "reg@example.com",
        email_verified: true,
      })
    );

    // Master Admin sets appConfig/karma
    await assertSucceeds(
      master.collection("appConfig").doc("karma").set({
        upiId: "jayatusuryapunj@upi",
        upiName: "Jayatu Surya Punj Sanstha",
        qrImageUrl: SAMPLE_DATA_URI,
        directoryFeeInr: 500,
        eventDateIso: "2026-12-13T08:00:00+05:30",
        venueHi: "शाहपुर",
        venueEn: "Shahpur",
        helplineNumbers: ["9827391061"],
        updatedAt: pastDate(),
      })
    );

    // Regular user can read appConfig but cannot overwrite it
    await assertSucceeds(regular.collection("appConfig").doc("karma").get());
    await assertFails(
      regular.collection("appConfig").doc("karma").update({ directoryFeeInr: 1 })
    );

    // Master Admin assigns Karma Admin role
    await assertSucceeds(
      master.collection("roleAssignments").doc("kadmin@example.com").set({
        email: "kadmin@example.com",
        role: "admin",
        assignedSegments: ["karma"],
        updatedAt: pastDate(),
      })
    );

    // Regular user cannot list roleAssignments
    await assertFails(regular.collection("roleAssignments").get());

    // Karma Admin can read own assignment and create matching profile
    await assertSucceeds(
      karmaAdmin.collection("roleAssignments").doc("kadmin@example.com").get()
    );
    await assertSucceeds(
      karmaAdmin.collection("users").doc("kadmin-uid").set({
        uid: "kadmin-uid",
        email: "kadmin@example.com",
        displayName: "Karma Admin",
        role: "admin",
        assignedSegments: ["karma"],
        karmaDirectoryPaid: false,
        language: "hi",
        createdAt: pastDate(),
      })
    );

    // Karma Admin can publish feed post; regular user cannot
    await assertSucceeds(
      karmaAdmin.collection("karmaFeed").doc("post-1").set({
        titleHi: "सम्मेलन अपडेट",
        titleEn: "Sammelan Update",
        bodyHi: "तैयारी पूर्ण",
        bodyEn: "Preparation complete",
        tag: "event",
        location: "Shahpur",
        pinned: true,
        authorName: "Karma Admin",
        createdAt: pastDate(),
      })
    );
    await assertSucceeds(regular.collection("karmaFeed").get());
    await assertFails(
      regular.collection("karmaFeed").doc("post-2").set({
        titleHi: "Unauthorized",
        titleEn: "Unauthorized",
        bodyHi: "No",
        bodyEn: "No",
        tag: "event",
        pinned: false,
        authorName: "Reg",
        createdAt: pastDate(),
      })
    );
  });

  it("allows both Master Admin and Admin to add multi-segment Staff and allows Staff GPS + Photo attendance", async () => {
    const master = dbFor(
      testEnv.authenticatedContext("master-uid", {
        email: "breakingnewswala.com@gmail.com",
        email_verified: true,
      })
    );
    const segmentAdmin = dbFor(
      testEnv.authenticatedContext("admin-uid", {
        email: "admin@example.com",
        email_verified: true,
      })
    );
    const staffMember = dbFor(
      testEnv.authenticatedContext("staff-uid", {
        email: "teacher@example.com",
        email_verified: true,
      })
    );
    const regularUser = dbFor(
      testEnv.authenticatedContext("user-uid", {
        email: "parent@example.com",
        email_verified: true,
      })
    );

    // Bootstrap Master Admin and Segment Admin user documents
    await assertSucceeds(
      master.collection("users").doc("master-uid").set({
        uid: "master-uid",
        email: "breakingnewswala.com@gmail.com",
        displayName: "Master Admin",
        role: "master_admin",
        assignedSegments: ["all"],
        karmaDirectoryPaid: false,
        language: "hi",
        createdAt: pastDate(),
      })
    );
    await assertSucceeds(
      master.collection("roleAssignments").doc("admin@example.com").set({
        email: "admin@example.com",
        role: "admin",
        assignedSegments: ["sea", "mothers-lap"],
        updatedAt: pastDate(),
      })
    );
    await assertSucceeds(
      segmentAdmin.collection("users").doc("admin-uid").set({
        uid: "admin-uid",
        email: "admin@example.com",
        displayName: "School Admin",
        role: "admin",
        assignedSegments: ["sea", "mothers-lap"],
        karmaDirectoryPaid: false,
        language: "hi",
        createdAt: pastDate(),
      })
    );

    // Segment Admin CANNOT assign another Admin or Master Admin
    await assertFails(
      segmentAdmin.collection("roleAssignments").doc("hacker@example.com").set({
        email: "hacker@example.com",
        role: "admin",
        assignedSegments: ["sea"],
        updatedAt: pastDate(),
      })
    );

    // Segment Admin CAN assign a Staff member across multiple segments (SEA + Mother's Lap) with per-segment roles & permissions
    await assertSucceeds(
      segmentAdmin.collection("roleAssignments").doc("teacher@example.com").set({
        email: "teacher@example.com",
        role: "staff",
        assignedSegments: ["sea", "mothers-lap"],
        segmentRoles: {
          "sea": "Senior Teacher / वरिष्ठ शिक्षक",
          "mothers-lap": "Playgroup Coordinator / प्लेग्रुप समन्वयक",
        },
        staffPermissions: ["attendance", "academics_classes", "notices_feed"],
        updatedAt: pastDate(),
      })
    );

    // Staff member signs in with Google (teacher@example.com) and creates matching Staff profile
    await assertSucceeds(
      staffMember.collection("users").doc("staff-uid").set({
        uid: "staff-uid",
        email: "teacher@example.com",
        displayName: "Smt. Anjali Chauhan",
        role: "staff",
        assignedSegments: ["sea", "mothers-lap"],
        segmentRoles: {
          "sea": "Senior Teacher / वरिष्ठ शिक्षक",
          "mothers-lap": "Playgroup Coordinator / प्लेग्रुप समन्वयक",
        },
        staffPermissions: ["attendance", "academics_classes", "notices_feed"],
        karmaDirectoryPaid: false,
        language: "hi",
        createdAt: pastDate(),
      })
    );

    // Regular user create
    await assertSucceeds(
      regularUser.collection("users").doc("user-uid").set({
        uid: "user-uid",
        email: "parent@example.com",
        displayName: "Parent User",
        role: "user",
        assignedSegments: [],
        karmaDirectoryPaid: false,
        language: "hi",
        createdAt: pastDate(),
      })
    );

    // Regular user CANNOT mark staff attendance
    await assertFails(
      regularUser.collection("staffAttendance").doc("att-bad").set({
        uid: "user-uid",
        userEmail: "parent@example.com",
        userName: "Parent User",
        userRole: "staff",
        segmentId: "sea",
        segmentName: "Surya Punj Educational Academy",
        designation: "Teacher",
        attendanceType: "check_in",
        latitude: 21.2379,
        longitude: 76.2208,
        accuracyMeters: 8.5,
        locationAddress: "Shahpur, Burhanpur (M.P.)",
        photoUrl: SAMPLE_DATA_URI,
        notes: "Morning shift",
        createdAt: pastDate(),
      })
    );

    // Staff member CAN submit GPS + Photo attendance
    await assertSucceeds(
      staffMember.collection("staffAttendance").doc("att-1").set({
        uid: "staff-uid",
        userEmail: "teacher@example.com",
        userName: "Smt. Anjali Chauhan",
        userRole: "staff",
        segmentId: "sea",
        segmentName: "Surya Punj Educational Academy",
        designation: "Senior Teacher / वरिष्ठ शिक्षक",
        attendanceType: "check_in",
        latitude: 21.2379,
        longitude: 76.2208,
        accuracyMeters: 8.5,
        locationAddress: "Shahpur, Burhanpur (M.P.)",
        photoUrl: SAMPLE_DATA_URI,
        notes: "Morning assembly & classes",
        createdAt: pastDate(),
      })
    );

    // Staff member can query their own attendance records
    await assertSucceeds(
      staffMember.collection("staffAttendance").where("uid", "==", "staff-uid").get()
    );

    // Regular user cannot read staff attendance
    await assertFails(regularUser.collection("staffAttendance").doc("att-1").get());
    await assertFails(regularUser.collection("staffAttendance").get());

    // Project-scoped Segment Admin CAN query staffAttendance within assigned segments, but NOT unfiltered across all projects
    await assertFails(segmentAdmin.collection("staffAttendance").get());
    await assertSucceeds(
      segmentAdmin.collection("staffAttendance").where("segmentId", "in", ["sea", "mothers-lap"]).get()
    );
    // Master Admin CAN list all staffAttendance records across all segments
    await assertSucceeds(master.collection("staffAttendance").get());
  });

  it("enforces video submission moderation and aligned queries on karmaVideos", async () => {
    const master = dbFor(
      testEnv.authenticatedContext("master-uid", {
        email: "breakingnewswala.com@gmail.com",
        email_verified: true,
      })
    );
    const alice = dbFor(
      testEnv.authenticatedContext("alice-uid", {
        email: "alice@example.com",
        email_verified: true,
      })
    );
    const bob = dbFor(
      testEnv.authenticatedContext("bob-uid", {
        email: "bob@example.com",
        email_verified: true,
      })
    );

    // Regular user cannot submit pre-approved video
    await assertFails(
      alice.collection("karmaVideos").doc("v-bad").set({
        title: "Self Approved",
        description: "Desc",
        videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        sourceType: "youtube",
        withEventFrame: true,
        uploadedByUid: "alice-uid",
        uploadedByName: "Alice",
        uploaderRole: "user",
        status: "approved",
        createdAt: pastDate(),
      })
    );

    // Regular user submits pending video
    await assertSucceeds(
      alice.collection("karmaVideos").doc("v1").set({
        title: "Community Promo",
        description: "Join us",
        videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        sourceType: "youtube",
        withEventFrame: true,
        uploadedByUid: "alice-uid",
        uploadedByName: "Alice",
        uploaderRole: "user",
        status: "pending",
        createdAt: pastDate(),
      })
    );

    // Aligned queries succeed; unfiltered list & cross-user pending read fail
    await assertSucceeds(alice.collection("karmaVideos").where("uploadedByUid", "==", "alice-uid").get());
    await assertSucceeds(bob.collection("karmaVideos").where("status", "==", "approved").get());
    await assertFails(bob.collection("karmaVideos").get());
    await assertFails(bob.collection("karmaVideos").doc("v1").get());

    // Master Admin approves video -> Bob can now read it
    await assertSucceeds(
      master.collection("karmaVideos").doc("v1").update({ status: "approved" })
    );
    await assertSucceeds(bob.collection("karmaVideos").doc("v1").get());
  });

  it("enforces matrimonial submission privacy, paid directory gating, and payment verification", async () => {
    const master = dbFor(
      testEnv.authenticatedContext("master-uid", {
        email: "breakingnewswala.com@gmail.com",
        email_verified: true,
      })
    );
    const alice = dbFor(
      testEnv.authenticatedContext("alice-uid", {
        email: "alice@example.com",
        email_verified: true,
      })
    );
    const bob = dbFor(
      testEnv.authenticatedContext("bob-uid", {
        email: "bob@example.com",
        email_verified: true,
      })
    );

    // Create user docs for Alice & Bob
    await assertSucceeds(
      alice.collection("users").doc("alice-uid").set({
        uid: "alice-uid",
        email: "alice@example.com",
        displayName: "Alice",
        role: "user",
        assignedSegments: [],
        karmaDirectoryPaid: false,
        language: "hi",
        createdAt: pastDate(),
      })
    );
    await assertSucceeds(
      bob.collection("users").doc("bob-uid").set({
        uid: "bob-uid",
        email: "bob@example.com",
        displayName: "Bob",
        role: "user",
        assignedSegments: [],
        karmaDirectoryPaid: false,
        language: "en",
        createdAt: pastDate(),
      })
    );

    // Alice submits matrimonial form
    await assertSucceeds(
      alice.collection("karmaSubmissions").doc("sub-1").set({
        refCode: "JSP-MAT-1234",
        formType: "matrimonial",
        submittedByUid: "alice-uid",
        submittedByEmail: "alice@example.com",
        submittedByName: "Alice",
        status: "pending",
        createdAt: pastDate(),
        matrimonial: {
          submittedByRelation: "father",
          gender: "groom",
          candidateName: "Harshvardhan",
          dobOrAge: "26",
          height: "5'10\"",
          education: "B.Tech",
          occupation: "Engineer",
          gotraOrKul: "Sisodia",
          fatherName: "Pratap",
          motherName: "Rekha",
          cityState: "Indore, MP",
          contactPhone: "9827000000",
          photoUrl: SAMPLE_DATA_URI,
        },
      })
    );

    // Master Admin approves Alice's matrimonial profile
    await assertSucceeds(
      master.collection("karmaSubmissions").doc("sub-1").update({ status: "approved" })
    );

    // Bob (unpaid) CANNOT read approved matrimonial directory
    await assertFails(
      bob
        .collection("karmaSubmissions")
        .where("formType", "==", "matrimonial")
        .where("status", "==", "approved")
        .get()
    );

    // Bob submits payment proof
    await assertSucceeds(
      bob.collection("karmaPayments").doc("pay-1").set({
        uid: "bob-uid",
        userEmail: "bob@example.com",
        userName: "Bob",
        amount: 500,
        utrNumber: "432910847291",
        screenshotUrl: SAMPLE_DATA_URI,
        status: "pending",
        createdAt: pastDate(),
      })
    );

    // Alice cannot read Bob's payment; Bob cannot self-approve
    await assertFails(alice.collection("karmaPayments").doc("pay-1").get());
    await assertFails(
      bob.collection("karmaPayments").doc("pay-1").update({
        status: "approved",
        reviewedAt: pastDate(),
      })
    );

    // Master Admin verifies payment & unlocks Bob's directory access
    await assertSucceeds(
      master.collection("karmaPayments").doc("pay-1").update({
        status: "approved",
        reviewedAt: pastDate(),
      })
    );
    await assertSucceeds(
      master.collection("users").doc("bob-uid").update({ karmaDirectoryPaid: true })
    );

    // Now Bob (paid) CAN list approved matrimonial directory!
    await assertSucceeds(
      bob
        .collection("karmaSubmissions")
        .where("formType", "==", "matrimonial")
        .where("status", "==", "approved")
        .get()
    );
  });

  it("allows Master Admin and Karma Admin to edit and approve matrimonial biodata while blocking regular users and non-matrimonial payload edits", async () => {
    const master = dbFor(
      testEnv.authenticatedContext("master-uid", {
        email: "breakingnewswala.com@gmail.com",
        email_verified: true,
      })
    );
    const karmaAdmin = dbFor(
      testEnv.authenticatedContext("kadmin-uid", {
        email: "kadmin@example.com",
        email_verified: true,
      })
    );
    const seaAdmin = dbFor(
      testEnv.authenticatedContext("sea-admin-uid", {
        email: "seaadmin@example.com",
        email_verified: true,
      })
    );
    const alice = dbFor(
      testEnv.authenticatedContext("alice-uid", {
        email: "alice@example.com",
        email_verified: true,
      })
    );

    // Seed Master Admin, Karma Admin, SEA Admin, and regular user Alice
    await assertSucceeds(
      master.collection("users").doc("master-uid").set({
        uid: "master-uid",
        email: "breakingnewswala.com@gmail.com",
        displayName: "Master Admin",
        role: "master_admin",
        assignedSegments: ["all"],
        karmaDirectoryPaid: false,
        language: "hi",
        createdAt: pastDate(),
      })
    );
    await assertSucceeds(
      master.collection("roleAssignments").doc("kadmin@example.com").set({
        email: "kadmin@example.com",
        role: "admin",
        assignedSegments: ["karma"],
        updatedAt: pastDate(),
      })
    );
    await assertSucceeds(
      karmaAdmin.collection("users").doc("kadmin-uid").set({
        uid: "kadmin-uid",
        email: "kadmin@example.com",
        displayName: "Karma Admin",
        role: "admin",
        assignedSegments: ["karma"],
        karmaDirectoryPaid: false,
        language: "hi",
        createdAt: pastDate(),
      })
    );
    await assertSucceeds(
      master.collection("roleAssignments").doc("seaadmin@example.com").set({
        email: "seaadmin@example.com",
        role: "admin",
        assignedSegments: ["sea"],
        updatedAt: pastDate(),
      })
    );
    await assertSucceeds(
      seaAdmin.collection("users").doc("sea-admin-uid").set({
        uid: "sea-admin-uid",
        email: "seaadmin@example.com",
        displayName: "SEA Admin",
        role: "admin",
        assignedSegments: ["sea"],
        karmaDirectoryPaid: false,
        language: "en",
        createdAt: pastDate(),
      })
    );
    await assertSucceeds(
      alice.collection("users").doc("alice-uid").set({
        uid: "alice-uid",
        email: "alice@example.com",
        displayName: "Alice",
        role: "user",
        assignedSegments: [],
        karmaDirectoryPaid: false,
        language: "hi",
        createdAt: pastDate(),
      })
    );

    const initialMatrimonial = {
      submittedByRelation: "father",
      gender: "bride",
      candidateName: "Kavya Tomar",
      dobOrAge: "24",
      height: "उपलब्ध नहीं है",
      education: "उपलब्ध नहीं है",
      occupation: "उपलब्ध नहीं है",
      gotraOrKul: "तोमर",
      fatherName: "Rajendra Tomar",
      motherName: "उपलब्ध नहीं है",
      cityState: "Burhanpur, MP",
      contactPhone: "9827000001",
    };

    // Alice submits pending matrimonial biodata with placeholder strings & missing photo
    await assertSucceeds(
      alice.collection("karmaSubmissions").doc("mat-1").set({
        refCode: "JSP-MAT-9001",
        formType: "matrimonial",
        submittedByUid: "alice-uid",
        submittedByEmail: "alice@example.com",
        submittedByName: "Alice",
        status: "pending",
        createdAt: pastDate(),
        matrimonial: initialMatrimonial,
      })
    );

    // Alice submits a non-matrimonial (meritorious_student) entry
    await assertSucceeds(
      alice.collection("karmaSubmissions").doc("stu-1").set({
        refCode: "JSP-STU-9002",
        formType: "meritorious_student",
        submittedByUid: "alice-uid",
        submittedByEmail: "alice@example.com",
        submittedByName: "Alice",
        status: "pending",
        createdAt: pastDate(),
        studentAward: {
          studentName: "Rohan",
          className: "12th",
          percentage: 92.5,
          schoolName: "SEA",
          district: "Burhanpur",
          parentName: "Suresh",
          contactPhone: "9827000002",
        },
      })
    );

    // Regular user (Alice) CANNOT edit or approve her own matrimonial entry
    await assertFails(
      alice.collection("karmaSubmissions").doc("mat-1").update({
        matrimonial: { ...initialMatrimonial, education: "MBA" },
        status: "approved",
      })
    );
    await assertFails(
      alice.collection("karmaSubmissions").doc("mat-1").update({
        status: "approved",
      })
    );

    // SEA Admin CANNOT edit or approve Karma matrimonial entry
    await assertFails(
      seaAdmin.collection("karmaSubmissions").doc("mat-1").update({
        matrimonial: { ...initialMatrimonial, education: "MBA" },
        status: "approved",
      })
    );

    // Karma Admin CAN edit pending matrimonial placeholders, add photoUrl, and keep pending or approve
    await assertSucceeds(
      karmaAdmin.collection("karmaSubmissions").doc("mat-1").update({
        matrimonial: {
          ...initialMatrimonial,
          height: "5'4\"",
          education: "MBA (Finance)",
          occupation: "Bank Analyst",
          motherName: "Sunita Tomar",
          photoUrl: SAMPLE_DATA_URI,
        },
        status: "pending",
        adminNote: "Updated missing details before approval",
      })
    );
    await assertSucceeds(
      karmaAdmin.collection("karmaSubmissions").doc("mat-1").update({
        status: "approved",
      })
    );

    // Karma Admin CAN also edit an already-approved matrimonial entry & set status back to pending or keep approved
    await assertSucceeds(
      karmaAdmin.collection("karmaSubmissions").doc("mat-1").update({
        matrimonial: {
          ...initialMatrimonial,
          height: "5'5\"",
          education: "MBA (Finance)",
          occupation: "Senior Analyst",
          motherName: "Sunita Tomar",
          photoUrl: SAMPLE_DATA_URI,
        },
        status: "approved",
      })
    );

    // Karma Admin CAN edit matrimonial fields without explicitly passing status or adminNote
    await assertSucceeds(
      karmaAdmin.collection("karmaSubmissions").doc("mat-1").update({
        matrimonial: {
          ...initialMatrimonial,
          height: "5'5\"",
          education: "MBA (Finance)",
          occupation: "Principal Analyst",
          motherName: "Sunita Tomar",
          photoUrl: SAMPLE_DATA_URI,
        },
      })
    );

    // Karma Admin CANNOT save invalid matrimonial schema (e.g., empty candidateName or extraneous field)
    await assertFails(
      karmaAdmin.collection("karmaSubmissions").doc("mat-1").update({
        matrimonial: {
          ...initialMatrimonial,
          candidateName: "",
        },
        status: "approved",
      })
    );
    await assertFails(
      karmaAdmin.collection("karmaSubmissions").doc("mat-1").update({
        matrimonial: {
          ...initialMatrimonial,
          extraField: "not_allowed",
        },
        status: "approved",
      })
    );

    // Master Admin CAN also edit and update matrimonial entry
    await assertSucceeds(
      master.collection("karmaSubmissions").doc("mat-1").update({
        matrimonial: {
          ...initialMatrimonial,
          height: "5'5\"",
          education: "MBA (Finance)",
          occupation: "Lead Analyst",
          motherName: "Sunita Tomar",
          photoUrl: SAMPLE_DATA_URI,
        },
        status: "rejected",
        adminNote: "Needs verification",
      })
    );

    // Karma Admin CANNOT modify immutable fields on matrimonial submission
    await assertFails(
      karmaAdmin.collection("karmaSubmissions").doc("mat-1").update({
        matrimonial: {
          ...initialMatrimonial,
          education: "MBA",
        },
        refCode: "JSP-MAT-HACK",
      })
    );
    await assertFails(
      karmaAdmin.collection("karmaSubmissions").doc("mat-1").update({
        matrimonial: {
          ...initialMatrimonial,
          education: "MBA",
        },
        submittedByUid: "kadmin-uid",
      })
    );
    await assertFails(
      karmaAdmin.collection("karmaSubmissions").doc("mat-1").update({
        matrimonial: {
          ...initialMatrimonial,
          education: "MBA",
        },
        formType: "enquiry",
      })
    );

    // Karma Admin CANNOT edit payload of non-matrimonial forms (only status in ['approved', 'rejected'] & adminNote)
    await assertFails(
      karmaAdmin.collection("karmaSubmissions").doc("stu-1").update({
        studentAward: {
          studentName: "Rohan",
          className: "12th",
          percentage: 99,
          schoolName: "SEA",
          district: "Burhanpur",
          parentName: "Suresh",
          contactPhone: "9827000002",
        },
        status: "approved",
      })
    );
    await assertFails(
      karmaAdmin.collection("karmaSubmissions").doc("stu-1").update({
        status: "pending",
      })
    );
    await assertSucceeds(
      karmaAdmin.collection("karmaSubmissions").doc("stu-1").update({
        status: "approved",
        adminNote: "Verified marksheet",
      })
    );
  });

  it("allows tightly constrained unauthenticated /register guest create on karmaSubmissions, blocks read/update/delete & spoofing, and allows Master Admin matrimonial refreshExisting updates", async () => {
    const guest = dbFor(testEnv.unauthenticatedContext());
    const master = dbFor(
      testEnv.authenticatedContext("master-uid", {
        email: "breakingnewswala.com@gmail.com",
        email_verified: true,
      })
    );
    const alice = dbFor(
      testEnv.authenticatedContext("alice-uid", {
        email: "alice@example.com",
        email_verified: true,
      })
    );

    const guestMatrimonial = {
      submittedByRelation: "father",
      gender: "groom",
      candidateName: "गौरव सिंह परिहार",
      dobOrAge: "12/04/1999",
      height: "5.8 फीट",
      complexion: "गोरा",
      education: "B.Tech",
      occupation: "Software Engineer",
      gotraOrKul: "परिहार",
      mamaGotra: "बैस",
      monthlyIncome: "₹ 75,000",
      fatherName: "श्री राजेंद्र सिंह परिहार",
      motherName: "श्रीमती सुनीता परिहार",
      cityState: "बुरहानपुर, म.प्र.",
      contactPhone: "9827000111",
      about: "संयुक्त परिवार",
      photoUrl: SAMPLE_DATA_URI,
    };

    // 1. Public guest create ALLOWED for matrimonial with compressed data:image/... photoUrl
    await assertSucceeds(
      guest.collection("karmaSubmissions").doc("guest-mat-1").set({
        refCode: "JSP-MAT-8001",
        formType: "matrimonial",
        submittedByUid: "public-guest",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "गौरव सिंह परिहार",
        status: "pending",
        createdAt: serverTs(),
        matrimonial: guestMatrimonial,
      })
    );

    // 2. Public guest create ALLOWED for matrimonial with https:// photoUrl and near-400KB data URI
    const largeValidDataUri = "data:image/jpeg;base64," + "A".repeat(400000);
    await assertSucceeds(
      guest.collection("karmaSubmissions").doc("guest-mat-2").set({
        refCode: "JSP-MAT-8002",
        formType: "matrimonial",
        submittedByUid: "public-guest",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "गौरव सिंह परिहार",
        status: "pending",
        createdAt: serverTs(),
        matrimonial: {
          ...guestMatrimonial,
          photoUrl: largeValidDataUri,
        },
      })
    );
    await assertSucceeds(
      guest.collection("karmaSubmissions").doc("guest-mat-3").set({
        refCode: "JSP-MAT-8003",
        formType: "matrimonial",
        submittedByUid: "public-guest",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "गौरव सिंह परिहार",
        status: "pending",
        createdAt: serverTs(),
        matrimonial: {
          ...guestMatrimonial,
          photoUrl: "https://example.com/photos/gaurav.jpg",
        },
      })
    );

    // 3. Public guest create ALLOWED for enquiry, meritorious_student, and samaj_gaurav
    await assertSucceeds(
      guest.collection("karmaSubmissions").doc("guest-enq-1").set({
        refCode: "JSP-ENQ-8004",
        formType: "enquiry",
        submittedByUid: "public-guest",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "रमेश सिंह",
        status: "pending",
        createdAt: serverTs(),
        enquiry: {
          fullName: "रमेश सिंह",
          phone: "9827000222",
          city: "शाहपुर",
          interest: "सम्मेलन सहयोग / स्वयंसेवक",
          message: "मैं सम्मेलन में स्वयंसेवक के रूप में जुड़ना चाहता हूँ।",
        },
      })
    );
    await assertSucceeds(
      guest.collection("karmaSubmissions").doc("guest-stu-1").set({
        refCode: "JSP-EDU-8005",
        formType: "meritorious_student",
        submittedByUid: "public-guest",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "आदित्य ठाकुर",
        status: "pending",
        createdAt: serverTs(),
        studentAward: {
          studentName: "आदित्य ठाकुर",
          className: "12th",
          percentage: 91.2,
          schoolName: "Surya Punj Educational Academy",
          district: "बुरहानपुर",
          parentName: "श्री सुरेश ठाकुर",
          contactPhone: "9827000333",
          marksheetUrl: SAMPLE_DATA_URI,
        },
      })
    );
    await assertSucceeds(
      guest.collection("karmaSubmissions").doc("guest-grv-1").set({
        refCode: "JSP-GRV-8006",
        formType: "samaj_gaurav",
        submittedByUid: "public-guest",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "डॉ. वीरेंद्र सिंह",
        status: "pending",
        createdAt: serverTs(),
        samajGaurav: {
          nomineeName: "डॉ. वीरेंद्र सिंह",
          field: "शिक्षा एवं समाज सेवा",
          district: "बुरहानपुर",
          achievements: "ग्रामीण क्षेत्र में निःशुल्क शिक्षा एवं स्वास्थ्य शिविर आयोजन।",
          contactPhone: "9827000444",
        },
      })
    );

    // 4. Public guest create DENIED for status == 'approved' or 'rejected'
    await assertFails(
      guest.collection("karmaSubmissions").doc("guest-bad-status").set({
        refCode: "JSP-MAT-8010",
        formType: "matrimonial",
        submittedByUid: "public-guest",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "गौरव",
        status: "approved",
        createdAt: serverTs(),
        matrimonial: guestMatrimonial,
      })
    );
    await assertFails(
      guest.collection("karmaSubmissions").doc("guest-bad-status-2").set({
        refCode: "JSP-ENQ-8011",
        formType: "enquiry",
        submittedByUid: "public-guest",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "रमेश",
        status: "rejected",
        createdAt: serverTs(),
        enquiry: {
          fullName: "रमेश",
          phone: "9827000222",
          city: "शाहपुर",
          interest: "स्वयंसेवक",
          message: "संदेश",
        },
      })
    );

    // 5. Public guest create DENIED for spoofed uid / spoofed email / adminNote / backdated createdAt
    await assertFails(
      guest.collection("karmaSubmissions").doc("guest-spoof-uid").set({
        refCode: "JSP-ENQ-8012",
        formType: "enquiry",
        submittedByUid: "alice-uid",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "Spoof",
        status: "pending",
        createdAt: serverTs(),
        enquiry: {
          fullName: "Spoof",
          phone: "9827000222",
          city: "Indore",
          interest: "Test",
          message: "Spoof uid",
        },
      })
    );
    await assertFails(
      guest.collection("karmaSubmissions").doc("guest-spoof-email").set({
        refCode: "JSP-ENQ-8013",
        formType: "enquiry",
        submittedByUid: "public-guest",
        submittedByEmail: "alice@example.com",
        submittedByName: "Spoof",
        status: "pending",
        createdAt: serverTs(),
        enquiry: {
          fullName: "Spoof",
          phone: "9827000222",
          city: "Indore",
          interest: "Test",
          message: "Spoof email",
        },
      })
    );
    await assertFails(
      guest.collection("karmaSubmissions").doc("guest-admin-note").set({
        refCode: "JSP-ENQ-8014",
        formType: "enquiry",
        submittedByUid: "public-guest",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "Note Inject",
        status: "pending",
        adminNote: "Auto verified",
        createdAt: serverTs(),
        enquiry: {
          fullName: "Note Inject",
          phone: "9827000222",
          city: "Indore",
          interest: "Test",
          message: "Inject adminNote",
        },
      })
    );
    await assertFails(
      guest.collection("karmaSubmissions").doc("guest-past-ts").set({
        refCode: "JSP-ENQ-8015",
        formType: "enquiry",
        submittedByUid: "public-guest",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "Past Date",
        status: "pending",
        createdAt: pastDate(),
        enquiry: {
          fullName: "Past Date",
          phone: "9827000222",
          city: "Indore",
          interest: "Test",
          message: "Backdated createdAt",
        },
      })
    );

    // 6. Public guest matrimonial create DENIED when photoUrl is missing, empty, SVG, oversized, or internal path
    const { photoUrl: _omitPhoto, ...matrimonialWithoutPhoto } = guestMatrimonial;
    await assertFails(
      guest.collection("karmaSubmissions").doc("guest-no-photo").set({
        refCode: "JSP-MAT-8016",
        formType: "matrimonial",
        submittedByUid: "public-guest",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "No Photo",
        status: "pending",
        createdAt: serverTs(),
        matrimonial: matrimonialWithoutPhoto,
      })
    );
    for (const badPhoto of [
      "",
      "directory-photos/sno-002.jpg",
      "data:image/svg+xml;base64,PHN2Zz4=",
      "javascript:alert(1)",
      "data:image/jpeg;base64," + "A".repeat(460000),
    ]) {
      await assertFails(
        guest.collection("karmaSubmissions").doc("guest-bad-photo").set({
          refCode: "JSP-MAT-8017",
          formType: "matrimonial",
          submittedByUid: "public-guest",
          submittedByEmail: "guest-signup@suryapunj.org",
          submittedByName: "Bad Photo",
          status: "pending",
          createdAt: serverTs(),
          matrimonial: {
            ...guestMatrimonial,
            photoUrl: badPhoto,
          },
        })
      );
    }

    // 7. Public guest read (get & list), update, and delete strictly DENIED (even on own guest doc)
    await assertFails(guest.collection("karmaSubmissions").doc("guest-mat-1").get());
    await assertFails(
      guest.collection("karmaSubmissions").where("submittedByUid", "==", "public-guest").get()
    );
    await assertFails(
      guest.collection("karmaSubmissions").doc("guest-mat-1").update({
        status: "approved",
      })
    );
    await assertFails(
      guest.collection("karmaSubmissions").doc("guest-mat-1").update({
        matrimonial: { ...guestMatrimonial, candidateName: "Tampered" },
      })
    );
    await assertFails(guest.collection("karmaSubmissions").doc("guest-mat-1").delete());

    // 8. Signed-in user CANNOT spoof public-guest uid/email
    await assertFails(
      alice.collection("karmaSubmissions").doc("alice-spoof-guest").set({
        refCode: "JSP-ENQ-8018",
        formType: "enquiry",
        submittedByUid: "public-guest",
        submittedByEmail: "guest-signup@suryapunj.org",
        submittedByName: "Alice",
        status: "pending",
        createdAt: serverTs(),
        enquiry: {
          fullName: "Alice",
          phone: "9827000555",
          city: "Indore",
          interest: "Test",
          message: "Spoof guest while signed in",
        },
      })
    );

    // 9. Master Admin CAN update existing karmaSubmissions/{docId} with { matrimonial: ... } (refreshExisting sync)
    await assertSucceeds(
      master.collection("karmaSubmissions").doc("guest-mat-1").update({
        matrimonial: {
          ...guestMatrimonial,
          serialNo: "98",
          contactPhone: "9424018069, 8871339540, 9589499393",
          photoUrl: SAMPLE_DATA_URI,
        },
      })
    );
    await assertSucceeds(
      master.collection("karmaSubmissions").doc("guest-mat-1").update({
        matrimonial: {
          ...guestMatrimonial,
          serialNo: "98",
          photoUrl: "directory-photos/sno-098.jpg",
        },
      })
    );
  });
});
