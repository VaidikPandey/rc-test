import {
    IHttp,
    IModify,
    IPersistence,
    IRead,
} from '@rocket.chat/apps-engine/definition/accessors';
import {
    ISlashCommand,
    SlashCommandContext,
} from '@rocket.chat/apps-engine/definition/slashcommands';
import { LifeJokerApp } from '../LifeJokerApp';

export class LifeJokeCommand implements ISlashCommand {
    public command = 'lifejoker-joke';
    public i18nParamsExample = '';
    public i18nDescription = 'Get a funny joke about life!';
    public providesPreview = false;

    constructor(private readonly app: LifeJokerApp) {}

    public async executor(
        context: SlashCommandContext,
        read: IRead,
        modify: IModify,
        http: IHttp,
        persis: IPersistence,
    ): Promise<void> {
        const url = 'https://icanhazdadjoke.com/';
        const options = {
            headers: {
                'Accept': 'application/json',
            },
        };

        const response = await http.get(url, options);

        if (response.statusCode !== 200 || !response.data || !response.data.joke) {
            this.app.getLogger().error('Failed to fetch joke', response);
            return await this.notifyUser(context, modify, 'Oops! I was going to tell a joke about life, but the internet had other plans. (Could not reach the joke service, please try again!)');
        }

        const joke = response.data.joke;
        const message = `${joke}\n\n_Life's like that—sometimes you just need to laugh at the little things!_`;

        await this.sendMessage(context, modify, message);
    }

    private async notifyUser(context: SlashCommandContext, modify: IModify, text: string): Promise<void> {
        const notifier = modify.getNotifier();
        const messageBuilder = notifier.getMessageBuilder();
        messageBuilder.setText(text);
        messageBuilder.setRoom(context.getRoom());
        await notifier.notifyUser(context.getSender(), messageBuilder.getMessage());
    }

    private async sendMessage(context: SlashCommandContext, modify: IModify, text: string): Promise<void> {
        const builder = modify.getCreator().startMessage();
        builder.setText(text);
        builder.setRoom(context.getRoom());
        await modify.getCreator().finish(builder);
    }
}
