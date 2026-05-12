import { useEffect, useState } from "react";
import { filesize } from "filesize";
import clsx from "clsx";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "ui/shadcn/dropdown-menu/DropdownMenu";
import { useChatSidebarContext } from "context/chat-sidebar/useChatSidebarContext";
import { useAuthorizationContext } from "context/authorization/useAuthorizationContext";
import { useLocalStorage } from "hooks/useLocalStorage/useLocalStorage";
import { ChatContextMessage, ChatLabel } from "context/message/MessageContext.types";
import { LocalStorageKeys } from "hooks/useLocalStorage/useLocalStorage.types";
import { useMessageContext } from "context/message/useMessageContext";
import { useFileContext } from "context/file/useFileContext";
import { Button } from "ui/button/Button";
import { SheetContent, SheetFooter } from "ui/shadcn/sheet/Sheet";
import { Typography } from "ui/typography/Typography";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "ui/shadcn/accordion/Accordion";
import { LocaleSelector } from "ui/locale-selector/LocaleSelector";
import { ThemeSelector } from "ui/theme-selector/ThemeSelector";
import { FileObject } from "context/file/FileContext.types";
import { useFormContext } from "context/form/useFormContext";
import { FormFieldNames } from "app/chat/dropbox-chat/DropboxChat.types";

import styles from "./ChatSidebar.module.scss";
import { ChatSidebarProps } from "./ChatSidebar.types";

type ExtractionItem = {
  content: string;
  id: string;
  source: string;
  status: "success" | "error";
  threadIndex?: number;
};

const getMessageContent = (message: ChatContextMessage) => (typeof message.content === "string" ? message.content : "");

const getExtractionTitle = (content: string) =>
  content
    .split("\n")
    .find((line) => line.trim())
    ?.trim() || "PDF extraction";

const isExtractionMessage = (message: ChatContextMessage) =>
  message.label === ChatLabel.chat_extract_pdf_success || message.label === ChatLabel.chat_extract_pdf_error;

const getExtractionItems = (messages: ChatContextMessage[], source: string, threadIndex?: number): ExtractionItem[] =>
  messages.reduce<ExtractionItem[]>((items, message, index) => {
    if (!isExtractionMessage(message)) {
      return items;
    }

    items.push({
      content: getMessageContent(message),
      id: [source, threadIndex, message.id, index].filter((item) => item !== undefined).join("-"),
      source,
      status: message.label === ChatLabel.chat_extract_pdf_success ? "success" : "error",
      threadIndex,
    });

    return items;
  }, []);

export const ChatSidebar: React.FC<ChatSidebarProps> = () => {
  const [threads, setThreads] = useState<ChatContextMessage[][]>([]);
  const [extractions, setExtractions] = useState<ExtractionItem[]>([]);

  const authContext = useAuthorizationContext();

  const chatSidebarContext = useChatSidebarContext();

  const messageContext = useMessageContext();

  const formContext = useFormContext();

  const fileContext = useFileContext();

  const ls = useLocalStorage();

  useEffect(() => {
    if (!chatSidebarContext.isOpen) {
      return;
    }

    const currentMessages = ls.get<ChatContextMessage[]>(LocalStorageKeys.messages) || [];
    const savedThreads = ls.get<ChatContextMessage[][]>(LocalStorageKeys.threads) || [];

    setThreads(savedThreads);
    setExtractions([
      ...getExtractionItems(currentMessages, "Current chat"),
      ...savedThreads.flatMap((thread, index) => getExtractionItems(thread, `Thread ${index + 1}`, index)),
    ]);
  }, [chatSidebarContext.isOpen]);

  useEffect(() => {
    if (!chatSidebarContext.isOpen) {
      return;
    }

    fileContext.getUserFiles();
  }, [chatSidebarContext.isOpen]);

  const onClickFileInquire = (file: FileObject) => {
    formContext.setFieldValue(FormFieldNames.message, `Let's work with this file: "${file.name}"`);

    chatSidebarContext.close();
  };

  const onClickExtractionUse = (extraction: ExtractionItem) => {
    formContext.setFieldValue(
      FormFieldNames.message,
      `Review this extracted PDF content and tell me the key points:\n\n${extraction.content}`,
    );

    chatSidebarContext.close();
  };

  const onClickExtractionOpenThread = (extraction: ExtractionItem) => {
    if (extraction.threadIndex === undefined) {
      return;
    }

    messageContext.loadMessageThread(extraction.threadIndex);
  };

  return (
    <SheetContent side="left" className={clsx(styles["chat-sidebar"], styles["chat-sidebar__sheet-content"])}>
      <div className={styles["chat-sidebar__header"]} />
      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="item-1">
          <AccordionTrigger>
            <Typography.Headline6 flat>Files</Typography.Headline6>
          </AccordionTrigger>
          <AccordionContent>
            <div className={styles["chat-sidebar__files"]}>
              {fileContext.userFiles.map((file) => (
                <div className={styles["chat-sidebar__file--item"]} key={file.id}>
                  <Typography.Description flat truncate>
                    {file.name}
                  </Typography.Description>
                  <div className={styles["chat-sidebar__file--item-options"]}>
                    <Typography.MiniDescription flat>{filesize(file.metadata.size)} </Typography.MiniDescription>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="text" size="xs" color="secondary">
                          Options
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56">
                        <DropdownMenuLabel>File Options</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                          <DropdownMenuItem onClick={() => onClickFileInquire(file)}>Inquire</DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-2">
          <AccordionTrigger>
            <Typography.Headline6 flat>Authorizations</Typography.Headline6>
          </AccordionTrigger>
          <AccordionContent>
            {authContext.authItems.map((item) => (
              <div className={styles["chat-sidebar__file--item"]} key={item.name.trim()}>
                <Typography.Description flat>{item.name}</Typography.Description>
                <div className={styles["chat-sidebar__file--item-options"]}>
                  <Typography.MiniDescription flat>
                    {item.isAuthorized ? "Authorized" : <span>Authorize</span>}
                  </Typography.MiniDescription>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="text" size="xs" color="secondary">
                        Options
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56">
                      <DropdownMenuGroup>
                        <DropdownMenuItem onClick={() => authContext.revokeAuth(item.key)}>Revoke</DropdownMenuItem>
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-3">
          <AccordionTrigger>
            <Typography.Headline6 flat>Extractions</Typography.Headline6>
          </AccordionTrigger>
          <AccordionContent>
            <div className={styles["chat-sidebar__extractions"]}>
              {extractions.length === 0 && (
                <Typography.Description className={styles["chat-sidebar__empty-state"]} flat>
                  No extractions yet
                </Typography.Description>
              )}
              {extractions.map((extraction) => (
                <div className={styles["chat-sidebar__extraction--item"]} key={extraction.id}>
                  <Typography.Description flat truncate>
                    {getExtractionTitle(extraction.content)}
                  </Typography.Description>
                  <div className={styles["chat-sidebar__extraction--item-options"]}>
                    <Typography.MiniDescription flat>
                      {extraction.source} - {extraction.status}
                    </Typography.MiniDescription>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="text" size="xs" color="secondary">
                          Options
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56">
                        <DropdownMenuGroup>
                          <DropdownMenuItem onClick={() => onClickExtractionUse(extraction)}>Use</DropdownMenuItem>
                          {extraction.threadIndex !== undefined && (
                            <DropdownMenuItem onClick={() => onClickExtractionOpenThread(extraction)}>
                              Open thread
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-4">
          <AccordionTrigger>
            <Typography.Headline6 flat>Threads</Typography.Headline6>
          </AccordionTrigger>
          <AccordionContent>
            {threads.map((item, index) => (
              <div
                className={styles["chat-sidebar__thread--item"]}
                key={item[0].id}
                onClick={() => messageContext.loadMessageThread(index)}
                role="button"
                tabIndex={0}
                onKeyPress={() => undefined}
              >
                <Typography.Description flat truncate>
                  {item[1].content}
                </Typography.Description>
              </div>
            ))}
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <SheetFooter className={styles["chat-sidebar__sheet-footer"]}>
        <LocaleSelector />
        <ThemeSelector />
      </SheetFooter>
    </SheetContent>
  );
};
