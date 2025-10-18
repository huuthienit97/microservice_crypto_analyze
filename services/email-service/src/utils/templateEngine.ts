import Handlebars from 'handlebars';
import { logger } from './logger';

class TemplateEngine {
  private compiledTemplates: Map<string, HandlebarsTemplateDelegate> = new Map();

  constructor() {
    this.registerHelpers();
  }

  private registerHelpers(): void {
    // Date formatting helper
    Handlebars.registerHelper('formatDate', (date: Date, format?: string) => {
      if (!date) return '';
      
      const d = new Date(date);
      if (format === 'short') {
        return d.toLocaleDateString();
      } else if (format === 'long') {
        return d.toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        });
      }
      return d.toLocaleDateString();
    });

    // Currency formatting helper
    Handlebars.registerHelper('formatCurrency', (amount: number, currency: string = 'USD') => {
      if (typeof amount !== 'number') return amount;
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency
      }).format(amount);
    });

    // Uppercase helper
    Handlebars.registerHelper('uppercase', (str: string) => {
      return typeof str === 'string' ? str.toUpperCase() : str;
    });

    // Lowercase helper
    Handlebars.registerHelper('lowercase', (str: string) => {
      return typeof str === 'string' ? str.toLowerCase() : str;
    });

    // Capitalize helper
    Handlebars.registerHelper('capitalize', (str: string) => {
      if (typeof str !== 'string') return str;
      return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    });

    // Conditional helper
    Handlebars.registerHelper('if_eq', function(this: any, a: any, b: any, options: any) {
      if (a === b) {
        return options.fn(this);
      } else {
        return options.inverse(this);
      }
    });

    // URL helper
    Handlebars.registerHelper('url', (path: string, baseUrl?: string) => {
      if (!path) return '';
      if (path.startsWith('http')) return path;
      const base = baseUrl || process.env.FRONTEND_URL || 'http://localhost:3000';
      return `${base}${path.startsWith('/') ? path : '/' + path}`;
    });

    logger.info('Handlebars helpers registered successfully');
  }

  compileTemplate(templateName: string, htmlContent: string): HandlebarsTemplateDelegate {
    try {
      const compiled = Handlebars.compile(htmlContent);
      this.compiledTemplates.set(templateName, compiled);
      logger.debug('Template compiled successfully', { templateName });
      return compiled;
    } catch (error: any) {
      logger.error('Template compilation failed', { templateName, error: error.message });
      throw new Error(`Failed to compile template: ${templateName}`);
    }
  }

  renderTemplate(templateName: string, variables: Record<string, any>): string {
    try {
      let compiled = this.compiledTemplates.get(templateName);
      
      if (!compiled) {
        throw new Error(`Template not found: ${templateName}`);
      }

      const rendered = compiled(variables);
      logger.debug('Template rendered successfully', { templateName, variables });
      return rendered;
    } catch (error: any) {
      logger.error('Template rendering failed', { templateName, error: error.message });
      throw new Error(`Failed to render template: ${templateName}`);
    }
  }

  renderFromString(templateString: string, variables: Record<string, any>): string {
    try {
      const compiled = Handlebars.compile(templateString);
      const rendered = compiled(variables);
      logger.debug('String template rendered successfully', { variables });
      return rendered;
    } catch (error: any) {
      logger.error('String template rendering failed', { error: error.message });
      throw new Error('Failed to render string template');
    }
  }

  // Clear compiled templates cache
  clearCache(): void {
    this.compiledTemplates.clear();
    logger.info('Template cache cleared');
  }

  // Get cached template
  getCachedTemplate(templateName: string): HandlebarsTemplateDelegate | undefined {
    return this.compiledTemplates.get(templateName);
  }

  // Check if template is cached
  isTemplateCached(templateName: string): boolean {
    return this.compiledTemplates.has(templateName);
  }

  // Get all cached template names
  getCachedTemplateNames(): string[] {
    return Array.from(this.compiledTemplates.keys());
  }
}

export const templateEngine = new TemplateEngine();
