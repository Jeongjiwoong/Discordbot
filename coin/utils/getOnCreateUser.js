import User from '../schemas/User.js';

export async function getOrCreateUser(userId) {
    let user = await User.findOne({ userId });
    if (!user) {
        user = await User.create({ userId });
    }
    return user;
}
