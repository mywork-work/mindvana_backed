import { prisma } from "../../../shared/databaseConnection.js";
import { Prisma } from "@prisma/client";
import { lazyEndInactiveSessions } from "../message/messageServices.js";

// Define the mapping from emotion strings to numerical scores
const emotionScores = {
    'Happy': 5,
    'Feeling OK': 4,
    'Anxious': 3,
    'Really Upset': 2,
    'Lose Control': 1,
};


// Helper function to calculate the average score from a list of check-ins based on emotion
const calculateAverageWellbeing = (checkIns) => {
    if (checkIns.length === 0) {
        return 0;
    }
    const totalScore = checkIns.reduce((acc, checkIn) => {
        // Default to Neutral (3) if emotion is not in the map
        const emotionScore = emotionScores[checkIn.emotion] || 3;
        return acc + emotionScore;
    }, 0);

    return totalScore / checkIns.length;
};


export const getDashboardData = async () => {
    // Define the maximum possible emotion score
    const MAX_SCORE = 5;
    const sevenDaysAgo = new Date(new Date().setDate(new Date().getDate() - 7));

    // 1. Get total number of students
    const totalStudents = await prisma.user.count({
        where: {
            role: 'STUDENT',
        },
    });

    // 2. Get all unique class names
    const classResults = await prisma.user.findMany({
        where: {
            role: 'STUDENT',
            className: { not: null },
        },
        distinct: ['className'],
        select: {
            className: true,
        },
    });
    const classes = classResults.map(c => c.className);
    const totalClasses = classes.length;

    // 3. Get overall average wellbeing for the last 7 days
    const allCheckIns = await prisma.checkIn.findMany({
        where: {
            createdAt: {
                gte: sevenDaysAgo,
            },
        },
        select: { emotion: true }
    });
    const averageWellbeingRaw = calculateAverageWellbeing(allCheckIns);
    const averageWellbeing = (averageWellbeingRaw / MAX_SCORE) * 100;

    // 4. Get students at risk (emotion is Sad or Anxious in last 7 days)
    const atRiskStudents = await prisma.checkIn.findMany({
        where: {
            emotion: {
                in: ['Lose Control', 'Really Upset']
            },
            createdAt: {
                gte: sevenDaysAgo,
            },
        },
        distinct: ['userId'],
    });
    const studentsAtRisk = atRiskStudents.length;

    // 5. Get class-wise data
    const classWiseData = await Promise.all(
        classes.map(async (className) => {
            const studentsInClass = await prisma.user.findMany({
                where: { className, role: 'STUDENT' },
                select: { id: true },
            });
            const studentIdsInClass = studentsInClass.map(s => s.id);

            // Get check-ins for this class from the last 7 days
            const classCheckIns = await prisma.checkIn.findMany({
                where: {
                    userId: { in: studentIdsInClass },
                    createdAt: { gte: sevenDaysAgo },
                },
                select: { emotion: true },
            });

            const classWellbeingRaw = calculateAverageWellbeing(classCheckIns);
            const classWellbeingScore = (classWellbeingRaw / MAX_SCORE) * 100;

            let totalMentorsAssigned = 0;
            if (studentIdsInClass.length > 0) {
                const mentorAssignments = await prisma.mentorAssignment.findMany({
                    where: { menteeId: { in: studentIdsInClass } },
                    distinct: ['mentorId'],
                });
                totalMentorsAssigned = mentorAssignments.length;
            }

            return {
                className,
                totalStudentsInClass: studentIdsInClass.length,
                totalMentorsAssigned,
                classWellbeingScore: parseFloat(classWellbeingScore.toFixed(2)),
            };
        })
    );

    // 6. Assemble the final dashboard object
    const dashboardData = {
        overall: {
            totalClasses,
            totalStudents,
            averageWellbeing: parseFloat(averageWellbeing.toFixed(2)),
            studentsAtRisk,
        },
        classWise: classWiseData,
    };

    return dashboardData;
};


export const getClassAnalytics = async (className) => {
    const MAX_SCORE = 5;

    // 1. Get all students in the class (case-insensitive)
    const studentsInClass = await prisma.user.findMany({
        where: {
            className: {
                equals: className,
                mode: 'insensitive'
            },
            role: 'STUDENT'
        },
        select: { id: true, fullName: true }
    });

    if (studentsInClass.length === 0) {
        return { message: "No students found in this class." };
    }
    const studentIdsInClass = studentsInClass.map(s => s.id);

    // 2. Get Top-Level Stats
    const totalMentorsAssigned = (await prisma.mentorAssignment.findMany({
        where: { menteeId: { in: studentIdsInClass } },
        distinct: ['mentorId'],
    })).length;

    // 3. Get Check-ins for different time periods
    const thirtyDaysAgo = new Date(new Date().setDate(new Date().getDate() - 30));
    const fourteenDaysAgo = new Date(new Date().setDate(new Date().getDate() - 14));
    const sevenDaysAgo = new Date(new Date().setDate(new Date().getDate() - 7));

    const checkInsLast30Days = await prisma.checkIn.findMany({
        where: {
            userId: { in: studentIdsInClass },
            createdAt: { gte: thirtyDaysAgo },
        },
        select: { userId: true, emotion: true, createdAt: true },
    });

    // 4. Calculate Wellbeing Graph Data
    const checkInsLast14Days = checkInsLast30Days.filter(c => new Date(c.createdAt) >= fourteenDaysAgo);
    const checkInsLast7Days = checkInsLast14Days.filter(c => new Date(c.createdAt) >= sevenDaysAgo);

    const score7 = (calculateAverageWellbeing(checkInsLast7Days) / MAX_SCORE) * 100;
    const score14 = (calculateAverageWellbeing(checkInsLast14Days) / MAX_SCORE) * 100;
    const score30 = (calculateAverageWellbeing(checkInsLast30Days) / MAX_SCORE) * 100;

    // 5. Calculate Mood Distribution
    const moodDistribution = checkInsLast30Days.reduce((acc, checkIn) => {
        acc[checkIn.emotion] = (acc[checkIn.emotion] || 0) + 1;
        return acc;
    }, {});

    // 6. Get Student List
    const studentList = await Promise.all(
        studentsInClass.map(async (student) => {
            // Filter check-ins for this student from the last 7 days
            const studentCheckins7Days = checkInsLast7Days.filter(c => c.userId === student.id);
            const studentWellbeingRaw = calculateAverageWellbeing(studentCheckins7Days);
            const wellbeingScore7days = (studentWellbeingRaw / MAX_SCORE) * 100;

            // Get assigned mentor names
            const assignments = await prisma.mentorAssignment.findMany({
                where: { menteeId: student.id },
                include: { mentor: { select: { fullName: true } } }
            });
            const assignedMentorNames = assignments.map(a => a.mentor.fullName);

            return {
                studentId: student.id,
                studentName: student.fullName,
                wellbeingScore7days: parseFloat(wellbeingScore7days.toFixed(2)),
                assignedMentorNames: assignedMentorNames,
            };
        })
    );


    // 7. Assemble final result
    const result = {
        className,
        totalStudentsInClass: studentIdsInClass.length,
        totalMentorsAssigned,
        currentWellbeingScore: parseFloat(score7.toFixed(2)),
        wellbeingScoreGraph: {
            sevenDays: parseFloat(score7.toFixed(2)),
            fourteenDays: parseFloat(score14.toFixed(2)),
            thirtyDays: parseFloat(score30.toFixed(2)),
        },
        moodDistribution,
        studentList,
    };

    return result;
};


export const getStudentProfile = async (studentId) => {
    const student = await prisma.user.findFirst({
        where: {
            id: studentId,
            role: 'STUDENT',
        },
        select: {
            id: true,
            email: true,
            role: true,
            createdAt: true,
            school: true,
            className: true,
            fullName: true,
            country: true,
            profileImage: true,
            skills: true,
            availability: true,
            bio: true,
            checkIns: {
                orderBy: {
                    createdAt: 'desc'
                },
                take: 5 // get last 5 checkins
            },
        }
    });
    return student;
};

export const updateStudentProfile = async (studentId, data) => {
    // Sanitize data to prevent updating sensitive fields
    const { password, role, ...updateData } = data;

    const updatedStudent = await prisma.user.update({
        where: {
            id: studentId,
            role: 'STUDENT'
        },
        data: updateData,
        select: {
            id: true,
            email: true,
            fullName: true,
            className: true,
            school: true,
            bio: true,
        }
    });
    return updatedStudent;
};

export const unassignMentor = async (menteeId, mentorId) => {
    const result = await prisma.mentorAssignment.deleteMany({
        where: {
            menteeId: menteeId,
            mentorId: mentorId,
        },
    });
    return result;
};

export const getEmotionalAnalytics = async () => {
    const MAX_SCORE = 5;
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);
    const sixtyDaysAgo = new Date(today);
    sixtyDaysAgo.setDate(today.getDate() - 60);

    const allStudents = await prisma.user.findMany({
        where: {
            role: 'STUDENT',
        },
        select: {
            id: true,
            fullName: true,
        },
    });
    const studentIds = allStudents.map(s => s.id);

    const allCheckIns = await prisma.checkIn.findMany({
        where: {
            userId: { in: studentIds },
            createdAt: {
                gte: sixtyDaysAgo, // Fetch enough data for 30-day and weekly comparisons
            },
        },
        select: {
            userId: true,
            emotion: true,
            createdAt: true,
        },
        orderBy: {
            createdAt: 'asc',
        },
    });

    // Helper to filter check-ins for a specific date range
    const filterCheckInsByDate = (checkIns, startDate, endDate) => {
        return checkIns.filter(checkIn =>
            checkIn.createdAt >= startDate && checkIn.createdAt < endDate
        );
    };

    // Calculate check-ins for different periods
    const last7DaysCheckIns = filterCheckInsByDate(allCheckIns, sevenDaysAgo, today);
    const last30DaysCheckIns = filterCheckInsByDate(allCheckIns, thirtyDaysAgo, today);
    const previous7DaysCheckIns = filterCheckInsByDate(allCheckIns, new Date(today.getFullYear(), today.getMonth(), today.getDate() - 14), sevenDaysAgo); // 8-14 days ago

    // --- KPIs ---
    // 1. Overall Wellbeing (Last 7 Days)
    const overallWellbeingRawLast7Days = calculateAverageWellbeing(last7DaysCheckIns);
    const overallWellbeingPercentage = parseFloat(((overallWellbeingRawLast7Days / MAX_SCORE) * 100).toFixed(2));

    // 2. Positive Emotions (Last 7 Days)
    const positiveEmotionsCount = last7DaysCheckIns.filter(ci => ci.emotion === 'Happy' || ci.emotion === 'Feeling Ok').length;
    const positiveEmotionsPercentage = last7DaysCheckIns.length > 0 ? parseFloat(((positiveEmotionsCount / last7DaysCheckIns.length) * 100).toFixed(2)) : 0;

    // 3. Students at Risk (Last 7 Days)
    const atRiskStudentsIds = [...new Set(last7DaysCheckIns.filter(ci => ci.emotion === 'Really Upset' || ci.emotion === 'Anxious').map(ci => ci.userId))];
    const studentsAtRiskCount = atRiskStudentsIds.length;

    // 4. Weekly Change in Wellbeing
    const overallWellbeingRawPrevious7Days = calculateAverageWellbeing(previous7DaysCheckIns);
    const overallWellbeingPercentagePrevious7Days = parseFloat(((overallWellbeingRawPrevious7Days / MAX_SCORE) * 100).toFixed(2));
    let weeklyChange = 0;
    if (overallWellbeingPercentagePrevious7Days > 0) {
        weeklyChange = parseFloat((((overallWellbeingPercentage - overallWellbeingPercentagePrevious7Days) / overallWellbeingPercentagePrevious7Days) * 100).toFixed(2));
    } else if (overallWellbeingPercentage > 0) {
        weeklyChange = 100; // Increased from zero
    }

    // --- Emotion Trend Graph (Wellbeing Score for 7 days and 30 days) ---
    const getDailyWellbeing = (checkInsForPeriod) => {
        const dailyData = {};
        checkInsForPeriod.forEach(checkIn => {
            const date = checkIn.createdAt.toISOString().split('T')[0];
            if (!dailyData[date]) {
                dailyData[date] = [];
            }
            dailyData[date].push(checkIn);
        });

        const trend = Object.keys(dailyData).sort().map(date => {
            const wellbeing = calculateAverageWellbeing(dailyData[date]);
            return {
                date: date,
                wellbeingScore: parseFloat(((wellbeing / MAX_SCORE) * 100).toFixed(2)),
            };
        });
        return trend;
    };

    const wellbeingTrend7Days = getDailyWellbeing(last7DaysCheckIns);
    const wellbeingTrend30Days = getDailyWellbeing(last30DaysCheckIns);

    // --- Mood Distribution (Last 7 Days) ---
    const allEmotions = ['Happy', 'Felling OK', 'Really Upset', 'Anxious', 'Lose Control'];
    const moodCountsLast7Days = last7DaysCheckIns.reduce((acc, checkIn) => {
        acc[checkIn.emotion] = (acc[checkIn.emotion] || 0) + 1;
        return acc;
    }, {});

    const moodDistributionLast7Days = {};
    allEmotions.forEach(emotion => {
        const count = moodCountsLast7Days[emotion] || 0;
        moodDistributionLast7Days[emotion] = last7DaysCheckIns.length > 0 ? parseFloat(((count / last7DaysCheckIns.length) * 100).toFixed(2)) : 0;
    });

    // --- Mood Comparisons (Weekly) ---
    const moodCountsPrevious7Days = previous7DaysCheckIns.reduce((acc, checkIn) => {
        acc[checkIn.emotion] = (acc[checkIn.emotion] || 0) + 1;
        return acc;
    }, {});

    const weeklyMoodChanges = {};
    allEmotions.forEach(emotion => {
        const currentWeekPercentage = moodDistributionLast7Days[emotion];
        const previousWeekCount = moodCountsPrevious7Days[emotion] || 0;
        const previousWeekPercentage = previous7DaysCheckIns.length > 0 ? parseFloat(((previousWeekCount / previous7DaysCheckIns.length) * 100).toFixed(2)) : 0;

        let change = 0;
        if (previousWeekPercentage > 0) {
            change = parseFloat((((currentWeekPercentage - previousWeekPercentage) / previousWeekPercentage) * 100).toFixed(2));
        } else if (currentWeekPercentage > 0) {
            change = 100; // Increased from zero
        }
        weeklyMoodChanges[emotion] = change;
    });

    // --- Key Insights ---
    const generateKeyInsights = async (overallWellbeing, weeklyChange, studentsAtRiskCount, moodDistribution, weeklyMoodChanges, atRiskStudentsIds) => {
        const insights = [];
        const totalStudents = allStudents.length;

        // Insight 1: Overall wellbeing
        if (overallWellbeing >= 70) {
            insights.push("Students generally report a high level of wellbeing.");
        } else if (overallWellbeing >= 50) {
            insights.push("Most students remain emotionally stable.");
        } else {
            insights.push("Overall student wellbeing is lower than ideal; further investigation may be needed.");
        }

        // Insight 2: Weekly change in wellbeing
        if (weeklyChange > 5) {
            insights.push("Overall student wellbeing has shown a significant positive trend this week.");
        } else if (weeklyChange < -5) {
            insights.push("Overall student wellbeing has decreased significantly this week. Consider scheduling wellness activities.");
        } else {
            insights.push("Overall student wellbeing has remained relatively stable this week.");
        }

        // Insight 3: Students at risk
        if (studentsAtRiskCount > 0) {
            const atRiskStudentNames = allStudents
                .filter(s => atRiskStudentsIds.includes(s.id))
                .map(s => s.name)
                .join(', ');
            insights.push(`${studentsAtRiskCount} students are currently identified as at-risk (${atRiskStudentNames}). Review their profiles and assign mentors if needed.`);
        } else {
            insights.push("No students are currently flagged as at-risk based on recent check-ins.");
        }

        // Insight 4: Positive trend (example from user, needs logic refinement)
        // This is a complex calculation needing individual student trend analysis over time.
        // For now, a simplified version based on overall wellbeing.
        if (overallWellbeing >= 75) { // Simplified
            insights.push("Many students are showing consistent positive trends in their emotional check-ins.");
        }

        // Insight 5: Stress levels
        if (weeklyMoodChanges['Lose Controle'] > 10 || weeklyMoodChanges['Really Upset'] > 10) {
            insights.push("Stress levels (Anxiety/Sadness) have increased notably this week. Consider scheduling wellness activities for affected students.");
        }

        return insights;
    };

    const keyInsights = await generateKeyInsights(
        overallWellbeingPercentage,
        weeklyChange,
        studentsAtRiskCount,
        moodDistributionLast7Days,
        weeklyMoodChanges,
        atRiskStudentsIds
    );

    return {
        overallWellbeingPercentage,
        positiveEmotionsPercentage,
        studentsAtRiskCount,
        weeklyChange,
        wellbeingTrend7Days,
        wellbeingTrend30Days,
        moodDistributionLast7Days,
        weeklyMoodChanges, // Includes change for each emotion
        keyInsights,
    };
};


// student perfomence
// src/services/analytics.service.ts
// src/utils/date.util.ts


export const daysAgo = (days) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000);

const MODULES = ["games", "checkIns", "journals", "messages"];

// Simple module engagement scoring function
// Generic engagement scoring
const moduleEngagementScore = (count) => {
  if (count === 0) return 0;
  if (count <= 2) return 50;
  return 100;
};

export class StudentPerformanceService {
  static async getStudentPerformanceDashboard() {
    /* ===============================
       FETCH ALL STUDENTS + GAME DATA
    =============================== */
    const students = await prisma.user.findMany({
      where: { role: 'STUDENT' },
      include: {
        playgroundResults: true,
        impulseResults: true,
        groupProjectResults: true,
        misinterpretedResults: true,
        checkIns: true,
        journals: true,
        messagesSent: true,
        messagesReceived: true,
      },
    });

    const totalStudents = students.length;

    /* ===============================
       INDIVIDUAL STUDENT ANALYTICS
    =============================== */
    const studentDetails = students.map((s) => {
      // 🎮 Games (ALL TYPES)
      const recentGames = [
        ...s.playgroundResults,
        ...s.impulseResults,
        ...s.groupProjectResults,
        ...s.misinterpretedResults,
      ].filter((g) =>
        (g.createdAt || g.created_at) >= daysAgo(7)
      );

      const recentCheckIns = s.checkIns.filter(
        (c) => c.createdAt >= daysAgo(7)
      );

      const recentJournals = s.journals.filter(
        (j) => j.createdAt >= daysAgo(7)
      );

      const recentMessages = [
        ...s.messagesSent,
        ...s.messagesReceived,
      ].filter((m) => m.createdAt >= daysAgo(7));

      /* ===============================
         MODULE ENGAGEMENT SCORES
      =============================== */
      const gameScore = moduleEngagementScore(recentGames.length);
      const checkInScore = moduleEngagementScore(recentCheckIns.length);
      const journalScore = moduleEngagementScore(recentJournals.length);
      const messageScore = moduleEngagementScore(recentMessages.length);

      const successScore = Math.round(
        (gameScore + checkInScore + journalScore + messageScore) / 4
      );

      /* ===============================
         PARTICIPATION %
      =============================== */
      const usedModules = [
        recentGames.length > 0,
        recentCheckIns.length > 0,
        recentJournals.length > 0,
        recentMessages.length > 0,
      ].filter(Boolean).length;

      const participationPercentage = Math.round(
        (usedModules / MODULES.length) * 100
      );

      /* ===============================
         LAST ACTIVE
      =============================== */
      const activityDates = [
        ...recentGames.map((g) => g.createdAt || g.created_at),
        ...s.checkIns.map((c) => c.createdAt),
        ...s.journals.map((j) => j.createdAt),
        ...s.messagesSent.map((m) => m.createdAt),
        ...s.messagesReceived.map((m) => m.createdAt),
      ];

      const lastActive = activityDates.length
        ? new Date(Math.max(...activityDates.map((d) => d.getTime())))
        : s.createdAt;

      /* ===============================
         MODULE BREAKDOWN
      =============================== */
      const moduleBreakdown = {
        games: recentGames.length > 0 ? 100 : 0,
        checkIns: recentCheckIns.length > 0 ? 100 : 0,
        journals: recentJournals.length > 0 ? 100 : 0,
        messages: recentMessages.length > 0 ? 100 : 0,
      };

      /* ===============================
         RISK STATUS
      =============================== */
      const riskStatus =
        successScore < 40
          ? 'AT_RISK'
          : successScore < 70
          ? 'NEEDS_ATTENTION'
          : 'GOOD';

      return {
        id: s.id,
        name: s.fullName,
        className: s.className || 'N/A',
        image: s.profileImage,
        lastActive,
        participationPercentage,
        successScore,
        moduleBreakdown,
        avgResponseTimeMs: 0,
        isActive: activityDates.some((d) => d >= daysAgo(7)),
        riskStatus,
      };
    });

    /* ===============================
       OVERVIEW
    =============================== */
    const activeStudents = studentDetails.filter((s) => s.isActive).length;
    const inactiveStudents = totalStudents - activeStudents;

    const avgPerformancePercentage = Math.round(
      studentDetails.reduce((a, s) => a + s.successScore, 0) /
        (studentDetails.length || 1)
    );

    /* ===============================
       MODULE PARTICIPATION %
    =============================== */
    const moduleParticipation = {
      games: Math.round(
        (students.filter(
          (s) =>
            s.playgroundResults.length ||
            s.impulseResults.length ||
            s.groupProjectResults.length ||
            s.misinterpretedResults.length
        ).length /
          totalStudents) *
          100
      ),
      checkIns: Math.round(
        (students.filter((s) => s.checkIns.length > 0).length /
          totalStudents) *
          100
      ),
      journals: Math.round(
        (students.filter((s) => s.journals.length > 0).length /
          totalStudents) *
          100
      ),
      messages: Math.round(
        (students.filter(
          (s) => s.messagesSent.length || s.messagesReceived.length
        ).length /
          totalStudents) *
          100
      ),
    };

    /* ===============================
       TOP & AT-RISK
    =============================== */
    const sortedByScore = [...studentDetails].sort(
      (a, b) => b.successScore - a.successScore
    );

    const topThree = sortedByScore.slice(0, 3);
    const atRisk = studentDetails.filter((s) => s.successScore < 40);

    /* ===============================
       WEEKLY ACTIVE GRAPH
    =============================== */
    const weeklyActiveGraph = [];
    for (let i = 6; i >= 0; i--) {
      const count = students.filter((s) =>
        [
          ...s.playgroundResults,
          ...s.impulseResults,
          ...s.groupProjectResults,
          ...s.misinterpretedResults,
          ...s.checkIns,
          ...s.journals,
        ].some(
          (a) =>
            (a.createdAt || a.created_at) >= daysAgo(i) &&
            (a.createdAt || a.created_at) < daysAgo(i - 1)
        )
      ).length;

      weeklyActiveGraph.push({
        day: i,
        activeStudents: count,
      });
    }

    /* ===============================
       FINAL RESPONSE
    =============================== */
    return {
      overview: {
        totalStudents,
        activeStudents,
        inactiveStudents,
        avgPerformancePercentage,
      },
      moduleParticipation,
      activeStudents: studentDetails.filter((s) => s.isActive),
      inactiveStudents: studentDetails.filter((s) => !s.isActive),
      students: studentDetails,
      topThree,
      atRisk,
      weeklyActiveGraph,
    };
  }
}


// mentor perfomence






const getResponseFactor = (avgResponseTimeMs) => {
  if (avgResponseTimeMs === 0) return 0.7; // no responses yet
  const hours = avgResponseTimeMs / 1000 / 60 / 60;
  if (hours < 1) return 1;
  if (hours < 3) return 0.9;
  if (hours < 6) return 0.8;
  return 0.7;
};

const formatResponseTime = (avgResponseTimeMs) => {
  if (avgResponseTimeMs === 0) return "No responses yet";
  const hours = Math.floor(avgResponseTimeMs / 1000 / 60 / 60);
  const minutes = Math.floor((avgResponseTimeMs / 1000 / 60) % 60);
  return `${hours}h ${minutes}m`;
};

const mentorEmotionScores = {
  Happy: 1,
  Neutral: 0.5,
  Sad: -1,
  Anxious: -0.5,
  Confused: -0.2,
};

const MAX_EMOTION_SCORE = 5;
const AT_RISK_THRESHOLD = 2.5;
const HIGH_RISK_THRESHOLD = 1.5;
// export const getMentorDashboard = async () => {
//   const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

//   // 1️⃣ Get all mentors with their mentees
//   const mentors = await prisma.user.findMany({
//     where: { role: "MENTOR" },
//     include: { mentorLinks: { include: { mentee: true } } }, // correct relation
//   });

//   let totalStudentsAssigned = 0;
//   let totalStudentsAtRisk = 0;
//   let totalSuccessScore = 0;
//   const mentorDetails = [];

//   for (const mentor of mentors) {
//     const students = mentor.mentorLinks.map((link) => link.mentee);
//     const assignedCount = students.length;
//     totalStudentsAssigned += assignedCount;

//     let atRiskCount = 0;
//     let engagementTotal = 0;

//     // Calculate mentor response time
//     const conversations = await prisma.conversation.findMany({
//       where: { senderId: mentor.id },
//       include: { messages: true },
//     });

//     let totalResponseMs = 0;
//     let responseCount = 0;

//     for (const conv of conversations) {
//       const sortedMessages = conv.messages.sort(
//         (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
//       );
//       for (let i = 1; i < sortedMessages.length; i++) {
//         const prev = sortedMessages[i - 1];
//         const curr = sortedMessages[i];
//         if (prev.senderId !== curr.senderId) {
//           totalResponseMs += new Date(curr.createdAt) - new Date(prev.createdAt);
//           responseCount++;
//         }
//       }
//     }

//     const avgResponseTimeMs = responseCount ? totalResponseMs / responseCount : 0;
//     const responseTimeStr = formatResponseTime(avgResponseTimeMs);
//     const responseFactor = getResponseFactor(avgResponseTimeMs);

//     // Calculate student engagement and risk
//     for (const student of students) {
//       const checkIns = await prisma.checkIn.findMany({
//         where: { userId: student.id, createdAt: { gte: sevenDaysAgo } },
//       });

//       const avgEmotion =
//         checkIns.length > 0
//           ? checkIns.reduce((acc, ci) => acc + (mentorEmotionScores[ci.emotion] || 0), 0) /
//             checkIns.length
//           : 1;

//       if (avgEmotion < 0) atRiskCount++;
//       engagementTotal += Math.max(0, avgEmotion * 100);
//     }

//     const avgEngagement = assignedCount ? engagementTotal / assignedCount : 0;
//     const successScore = assignedCount
//       ? ((assignedCount - atRiskCount) / assignedCount) * 100 * responseFactor
//       : 100 * responseFactor;

//     totalSuccessScore += successScore;
//     totalStudentsAtRisk += atRiskCount;

//     mentorDetails.push({
//       mentorId: mentor.id,
//       name: mentor.fullName,
//       image: mentor.profileImage,
//       responseTime: responseTimeStr,
//       successScore: parseFloat(successScore.toFixed(2)),
//       studentsAssigned: assignedCount,
//       studentsAtRisk: atRiskCount,
//       avgEngagement: parseFloat(avgEngagement.toFixed(2)),
//       lastActive: mentor.updatedAt,
//     });
//   }

//   const totalMentors = mentors.length;
//   const avgSuccessScore = totalMentors ? totalSuccessScore / totalMentors : 0;

//   // Top performers
//   const topPerformers = mentorDetails
//     .filter((m) => m.successScore >= 40)
//     .sort((a, b) => b.successScore - a.successScore)
//     .slice(0, 5);

//   // Low performers
//   const lowPerformers = mentorDetails
//     .filter((m) => m.successScore < 40)
//     .sort((a, b) => a.successScore - b.successScore)
//     .slice(0, 5);

//   // Weekly trend
//   const weeklyTrend = [];
//   for (let i = 6; i >= 0; i--) {
//     const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
//     const dateStr = date.toISOString().split("T")[0];
//     const avgEngagementDay =
//       mentorDetails.reduce((sum, m) => sum + m.avgEngagement, 0) / mentorDetails.length;
//     weeklyTrend.push({
//       date: dateStr,
//       avgSuccessScore: parseFloat(avgSuccessScore.toFixed(2)),
//       avgEngagement: parseFloat(avgEngagementDay.toFixed(2)),
//     });
//   }

//   // 2️⃣ Students at risk
//   const students = await prisma.user.findMany({
//     where: { role: "STUDENT" },
//     include: {
//       checkIns: true,
//       menteeLinks: { include: { mentor: true } }, // correct relation for mentee
//     },
//   });

//   const studentsAtRiskDetails = students
//     .map((student) => {
//       const recentCheckIns = student.checkIns.filter(
//         (ci) => ci.createdAt >= sevenDaysAgo
//       );

//       const avgEmotion =
//         recentCheckIns.length > 0
//           ? recentCheckIns.reduce((acc, ci) => acc + (mentorEmotionScores[ci.emotion] || 0), 0) /
//             recentCheckIns.length
//           : 1;

//       if (avgEmotion >= 0) return null;

//       const mentorAssignment = student.menteeLinks[0]; // correct relation

//       return {
//         studentId: student.id,
//         name: student.fullName,
//         image: student.profileImage || null,
//         class: student.className,
//         mentor: mentorAssignment ? mentorAssignment.mentor.fullName : "Unassigned",
//         riskLevel: avgEmotion < -0.5 ? "High" : "Medium",
//         score: parseFloat((Math.abs(avgEmotion) * 100).toFixed(2)),
//         emotion:
//           recentCheckIns.length > 0
//             ? recentCheckIns[recentCheckIns.length - 1].emotion
//             : "Neutral",
//         lastActive: student.updatedAt,
//       };
//     })
//     .filter(Boolean);

//   return {
//     totalMentors,
//     avgSuccessScore: parseFloat(avgSuccessScore.toFixed(2)),
//     totalStudentsAssigned,
//     studentsAtRisk: studentsAtRiskDetails.length,
//     mentorDetails,
//     topPerformers: topPerformers.length > 0 ? topPerformers : "No top performers",
//     lowPerformers: lowPerformers.length > 0 ? lowPerformers : "No low performers",
//     weeklyTrend,
//     studentsAtRiskDetails,
//   };
// };

export const getMentorDashboard = async () => {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // 1️⃣ Get mentors with mentees
  const mentors = await prisma.user.findMany({
    where: { role: 'MENTOR' },
    include: {
      mentorLinks: {
        include: { mentee: true },
      },
    },
  });

  let totalStudentsAssigned = 0;
  let totalStudentsAtRisk = 0;
  let totalSuccessScore = 0;
  const mentorDetails = [];

  for (const mentor of mentors) {
    const students = mentor.mentorLinks.map((link) => link.mentee);
    const assignedCount = students.length;
    totalStudentsAssigned += assignedCount;

    let atRiskCount = 0;
    let engagementTotal = 0;

    // 🕒 Mentor response time
    const conversations = await prisma.conversation.findMany({
      where: { senderId: mentor.id },
      include: { messages: true },
    });

    let totalResponseMs = 0;
    let responseCount = 0;

    for (const conv of conversations) {
      const sortedMessages = conv.messages.sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );

      for (let i = 1; i < sortedMessages.length; i++) {
        const prev = sortedMessages[i - 1];
        const curr = sortedMessages[i];

        if (prev.senderId !== curr.senderId) {
          totalResponseMs +=
            new Date(curr.createdAt).getTime() -
            new Date(prev.createdAt).getTime();
          responseCount++;
        }
      }
    }

    const avgResponseTimeMs = responseCount
      ? totalResponseMs / responseCount
      : 0;

    const responseTimeStr = formatResponseTime(avgResponseTimeMs);
    const responseFactor = getResponseFactor(avgResponseTimeMs);

    // 🎓 Student engagement & risk
    for (const student of students) {
      const checkIns = await prisma.checkIn.findMany({
        where: {
          userId: student.id,
          createdAt: { gte: sevenDaysAgo },
        },
      });

      const avgEmotion =
        checkIns.length > 0
          ? checkIns.reduce(
              (sum, ci) => sum + (emotionScores[ci.emotion] || 3),
              0
            ) / checkIns.length
          : 3;

      // 🚨 Risk detection
      if (avgEmotion <= AT_RISK_THRESHOLD) {
        atRiskCount++;
      }

      // 📊 Engagement (0–100)
      const engagementScore = (avgEmotion / MAX_EMOTION_SCORE) * 100;
      engagementTotal += engagementScore;
    }

    const avgEngagement = assignedCount
      ? engagementTotal / assignedCount
      : 0;

    // 🏆 Mentor success score
    const studentHealthScore = assignedCount
      ? ((assignedCount - atRiskCount) / assignedCount) * 100
      : 100;

    const successScore =
      (studentHealthScore * 0.7 + avgEngagement * 0.3) * responseFactor;

    totalStudentsAtRisk += atRiskCount;
    totalSuccessScore += successScore;

    mentorDetails.push({
      mentorId: mentor.id,
      name: mentor.fullName,
      image: mentor.profileImage,
      responseTime: responseTimeStr,
      successScore: parseFloat(successScore.toFixed(2)),
      studentsAssigned: assignedCount,
      studentsAtRisk: atRiskCount,
      avgEngagement: parseFloat(avgEngagement.toFixed(2)),
      lastActive: mentor.updatedAt,
    });
  }

  const totalMentors = mentors.length;
  const avgSuccessScore = totalMentors
    ? totalSuccessScore / totalMentors
    : 0;

  // ⭐ Top performers
  const topPerformers = mentorDetails
    .filter((m) => m.successScore >= 40)
    .sort((a, b) => b.successScore - a.successScore)
    .slice(0, 5);

  // ⚠️ Low performers
  const lowPerformers = mentorDetails
    .filter((m) => m.successScore < 40)
    .sort((a, b) => a.successScore - b.successScore)
    .slice(0, 5);

  // 📈 Weekly trend
  const weeklyTrend = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().split('T')[0];

    const avgEngagementDay =
      mentorDetails.reduce((sum, m) => sum + m.avgEngagement, 0) /
      mentorDetails.length;

    weeklyTrend.push({
      date: dateStr,
      avgSuccessScore: parseFloat(avgSuccessScore.toFixed(2)),
      avgEngagement: parseFloat(avgEngagementDay.toFixed(2)),
    });
  }

  // 🚨 Students at risk
  const students = await prisma.user.findMany({
    where: { role: 'STUDENT' },
    include: {
      checkIns: true,
      menteeLinks: { include: { mentor: true } },
    },
  });

  const studentsAtRiskDetails = students
    .map((student) => {
      const recentCheckIns = student.checkIns.filter(
        (ci) => ci.createdAt >= sevenDaysAgo
      );

      const avgEmotion =
        recentCheckIns.length > 0
          ? recentCheckIns.reduce(
              (sum, ci) => sum + (emotionScores[ci.emotion] || 3),
              0
            ) / recentCheckIns.length
          : 3;

      if (avgEmotion > AT_RISK_THRESHOLD) return null;

      const mentorAssignment = student.menteeLinks[0];

      return {
        studentId: student.id,
        name: student.fullName,
        image: student.profileImage || null,
        class: student.className,
        mentor: mentorAssignment
          ? mentorAssignment.mentor.fullName
          : 'Unassigned',
        riskLevel:
          avgEmotion <= HIGH_RISK_THRESHOLD ? 'High' : 'Medium',
        score: parseFloat(
          (((AT_RISK_THRESHOLD - avgEmotion) / AT_RISK_THRESHOLD) * 100).toFixed(
            2
          )
        ),
        emotion:
          recentCheckIns.length > 0
            ? recentCheckIns[recentCheckIns.length - 1].emotion
            : 'Feeling OK',
        lastActive: student.updatedAt,
      };
    })
    .filter(Boolean);

  return {
    totalMentors,
    avgSuccessScore: parseFloat(avgSuccessScore.toFixed(2)),
    totalStudentsAssigned,
    studentsAtRisk: studentsAtRiskDetails.length,
    mentorDetails,
    topPerformers:
      topPerformers.length > 0 ? topPerformers : 'No top performers',
    lowPerformers:
      lowPerformers.length > 0 ? lowPerformers : 'No low performers',
    weeklyTrend,
    studentsAtRiskDetails,
  };
};

//at risk students


// Emotion scoring for risk calculation
;


// export const getStudentsAtRisk = async () => {
//   const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
//   const MAX_SCORE = 5; // same as class analytics

//   // Fetch all students with check-ins and modules
//   const students = await prisma.user.findMany({
//     where: { role: "STUDENT" },
//     include: {
//       checkIns: true,
//       games: true,
//       journals: true,
//       messagesSent: true,
//       messagesReceived: true,
//       menteeLinks: { include: { mentor: true } },
//     },
//   });

//   const studentsAtRiskDetails = await Promise.all(
//     students.map(async (student) => {
//       // Filter last 7 days check-ins
//       const recentCheckIns = student.checkIns.filter(
//         (ci) => ci.createdAt >= sevenDaysAgo
//       );

//       if (recentCheckIns.length === 0) return null;

//       // Calculate average wellbeing like class analytics
//       const avgWellbeing = calculateAverageWellbeing(recentCheckIns);
//       const score = (avgWellbeing / MAX_SCORE) * 100;

//       // Only students with score < 50 considered at risk
//       if (score >= 50) return null;

//       // Module participation (last 7 days)
//       const totalModules = 4;
//       const participatedModules = [
//         student.games.some((g) => g.createdAt >= sevenDaysAgo),
//         student.checkIns.some((c) => c.createdAt >= sevenDaysAgo),
//         student.journals.some((j) => j.createdAt >= sevenDaysAgo),
//         [...student.messagesSent, ...student.messagesReceived].some(
//           (m) => m.createdAt >= sevenDaysAgo
//         ),
//       ].filter(Boolean).length;
//       const participationPercentage = Math.round(
//         (participatedModules / totalModules) * 100
//       );

//       // Mentor assignment
//       const mentorAssignment = student.menteeLinks[0];

//       return {
//         studentId: student.id,
//         name: student.fullName,
//         image: student.profileImage || null,
//         class: student.className || "N/A",
//         mentor: mentorAssignment ? mentorAssignment.mentor.fullName : "Unassigned",
//         riskLevel: score < 30 ? "High" : "Medium",
//         score: parseFloat(score.toFixed(2)), // from check-in mode
//         participationPercentage,
//         lastActive: student.updatedAt,
//         // Optional: last emotion recorded
//         emotion:
//           recentCheckIns.length > 0
//             ? recentCheckIns[recentCheckIns.length - 1].emotion
//             : "Neutral",
//       };
//     })
//   );

//   return {
//     totalAtRisk: studentsAtRiskDetails.filter(Boolean).length,
//     studentsAtRiskDetails: studentsAtRiskDetails.filter(Boolean),
//   };
// };

export const getStudentsAtRisk = async () => {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const students = await prisma.user.findMany({
    where: { role: "STUDENT" },
    include: {
      checkIns: true,
      games: true,
      journals: true,
      messagesSent: true,
      messagesReceived: true,
      menteeLinks: { include: { mentor: true } },
    },
  });

  const studentsAtRiskDetails = students
    .map((student) => {
      const recentCheckIns = student.checkIns.filter(
        (ci) => ci.createdAt >= sevenDaysAgo
      );

      // ❌ No recent check-ins → not at risk
      if (recentCheckIns.length === 0) return null;

      // ✅ Check for risk emotions
      const riskCheckIn = recentCheckIns.find((ci) =>
        ["Lose Control", "Really Upset"].includes(ci.emotion)
      );

      if (!riskCheckIn) return null;

      // Module participation
      const totalModules = 4;
      const participatedModules = [
        student.games.some((g) => g.createdAt >= sevenDaysAgo),
        recentCheckIns.length > 0,
        student.journals.some((j) => j.createdAt >= sevenDaysAgo),
        [...student.messagesSent, ...student.messagesReceived].some(
          (m) => m.createdAt >= sevenDaysAgo
        ),
      ].filter(Boolean).length;

      const participationPercentage = Math.round(
        (participatedModules / totalModules) * 100
      );

      const mentorAssignment = student.menteeLinks[0];

      return {
        studentId: student.id,
        name: student.fullName,
        image: student.profileImage || null,
        class: student.className || "N/A",
        mentor: mentorAssignment
          ? mentorAssignment.mentor.fullName
          : "Unassigned",
        riskLevel:
          riskCheckIn.emotion === "Lose Control" ? "High" : "Medium",
        triggerEmotion: riskCheckIn.emotion,
        participationPercentage,
        lastActive: student.updatedAt,
      };
    })
    .filter(Boolean);

  return {
    totalAtRisk: studentsAtRiskDetails.length,
    studentsAtRiskDetails,
  };
};





/**
 * Fetch all mentors with their assigned students,
 * calculate success score, students at risk, and engagement.
 */
export const getAllMentorservicess = async () => {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // Helper: mentor emotion scores
const mentorEmotionScores = {
  Happy: 1,
  "Feeling OK": 0.5,
  "Really Upset": -1,
  Anxious: -0.5,
  "Lose Control": -0.2,
};


  // Helper: response factor based on avg response time
  const getResponseFactor = (avgResponseTimeMs) => {
    if (avgResponseTimeMs === 0) return 0.7;
    const hours = avgResponseTimeMs / 1000 / 60 / 60;
    if (hours < 1) return 1;
    if (hours < 3) return 0.9;
    if (hours < 6) return 0.8;
    return 0.7;
  };

  // 1️⃣ Fetch mentors with assigned mentees and check-ins
  const mentorsWithLinks = await prisma.user.findMany({
    where: { role: 'MENTOR' },
    select: {
      id: true,
      fullName: true,
      email: true,
      profileImage: true,
      country: true,
      skills: true,
      availability: true,
      bio: true,
      mentorLinks: {
        select: {
          mentee: {
            select: {
              id: true,
              checkIns: true,
            },
          },
        },
      },
    },
  });

  const mentors = [];

  for (const mentor of mentorsWithLinks) {
    const students = mentor.mentorLinks.map((link) => link.mentee);
    const studentsAssigned = students.length;

    let studentsAtRisk = 0;
    let totalEngagement = 0;

    // 2️⃣ Calculate student engagement and risk
    for (const student of students) {
      const recentCheckIns = student.checkIns.filter(
        (ci) => ci.createdAt >= sevenDaysAgo
      );

      const avgEmotion = recentCheckIns.length
        ? recentCheckIns.reduce(
            (acc, ci) => acc + (mentorEmotionScores[ci.emotion] || 0),
            0
          ) / recentCheckIns.length
        : 1;

      if (avgEmotion < 0) studentsAtRisk++;
      totalEngagement += Math.max(0, avgEmotion * 100);
    }

    const avgEngagement = studentsAssigned ? totalEngagement / studentsAssigned : 0;

    // 3️⃣ Calculate mentor response time
    const conversations = await prisma.conversation.findMany({
      where: { senderId: mentor.id },
      include: { messages: true },
    });

    let totalResponseMs = 0;
    let responseCount = 0;

    for (const conv of conversations) {
      const sortedMessages = conv.messages.sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
      for (let i = 1; i < sortedMessages.length; i++) {
        const prev = sortedMessages[i - 1];
        const curr = sortedMessages[i];
        if (prev.senderId !== curr.senderId) {
          totalResponseMs += new Date(curr.createdAt).getTime() - new Date(prev.createdAt).getTime();
          responseCount++;
        }
      }
    }

    const avgResponseTimeMs = responseCount ? totalResponseMs / responseCount : 0;
    const responseFactor = getResponseFactor(avgResponseTimeMs);

    // 4️⃣ Success score includes response factor
    const successScore = studentsAssigned
      ? ((studentsAssigned - studentsAtRisk) / studentsAssigned) * 100 * responseFactor
      : 100 * responseFactor;

    const { mentorLinks, ...rest } = mentor;

    mentors.push({
      ...rest,
      assignedStudentIds: mentorLinks.map((link) => link.mentee.id),
      studentsAssigned,
      studentsAtRisk,
      avgEngagement: parseFloat(avgEngagement.toFixed(2)),
      successScore: parseFloat(successScore.toFixed(2)),
      avgResponseTimeMs,
    });
  }

  return mentors;
};


//lst of notifications
export const getAllNotifications = async () => {
  const notifications = await prisma.notification.findMany({
    orderBy: { createdAt: 'desc' }, // latest first
    select: {
      id: true,
      title: true,
      message: true,
      seen: true,
      createdAt: true,
    },
  });

  return notifications;
};


// mark
export const markNotificationAsSeen = async (notificationId) => {
  return prisma.notification.update({
    where: { id: notificationId },
    data: { seen: true },
  });
};

//sessions 
export const getAllChatSessions = async () => {
  // 1️⃣ End inactive sessions
  await lazyEndInactiveSessions();

  // 2️⃣ Fetch all sessions including stats
  const sessions = await prisma.chatSession.findMany({
    orderBy: { startedAt: "desc" },
    include: {
      student: { select: { id: true, fullName: true, profileImage: true } },
      facilitator: { select: { id: true, fullName: true, profileImage: true } },
    },
  });

  // 3️⃣ Map to clean output
  return sessions.map((s) => ({
    sessionId: s.id,
    student: {
      id: s.student.id,
      name: s.student.fullName,
      image: s.student.profileImage,
    },
    facilitator: {
      id: s.facilitator.id,
      name: s.facilitator.fullName,
      image: s.facilitator.profileImage,
    },
    facilitatorRole: s.facilitatorRole,
    status: s.status,
    startedAt: s.startedAt,
    endedAt: s.endedAt,
    totalMessages: s.totalMessages || 0,
    avgResponseMs: s.avgResponseMs || null,
    comments: s.comments || null,
  }));
};