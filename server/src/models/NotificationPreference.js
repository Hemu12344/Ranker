import mongoose from 'mongoose'

const preferencesSchema = new mongoose.Schema(
{
emailNotifications: {
type: Boolean,
default: true,
},
inAppNotifications: {
type: Boolean,
default: true,
},
scanCompleted: {
type: Boolean,
default: true,
},
scanFailed: {
type: Boolean,
default: true,
},
weeklyReports: {
type: Boolean,
default: true,
},
competitorActivity: {
type: Boolean,
default: false,
},
monitoringAlerts: {
type: Boolean,
default: true,
},
rankingChanges: {
type: Boolean,
default: true,
},
recommendations: {
type: Boolean,
default: true,
},
productUpdates: {
type: Boolean,
default: false,
},
securityAlerts: {
type: Boolean,
default: true,
},
},
{ _id: false }
)

const notificationPreferenceSchema = new mongoose.Schema(
{
user: {
type: mongoose.Schema.Types.ObjectId,
ref: 'User',
required: true,
},
workspace: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Workspace',
required: true,
},
preferences: {
type: preferencesSchema,
default: () => ({}),
},
},
{
timestamps: true,
}
)

notificationPreferenceSchema.index(
{ user: 1, workspace: 1 },
{ unique: true }
)

const NotificationPreference =
mongoose.models.NotificationPreference ||
mongoose.model(
'NotificationPreference',
notificationPreferenceSchema
)

export default NotificationPreference


